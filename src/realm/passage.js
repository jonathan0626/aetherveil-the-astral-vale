import * as T from 'three'
import { gate, gateOpening, offsetZ, leafAngle, touchesLeaf } from './threshold.js'

// Map the eye into both local origins, with one lens and no texture copy.
// Cull the remote scene as soon as the opening leaves the view frustum.
export function passage(renderer, light, valley, sun) {
  const outdoor = new T.PerspectiveCamera(),
    hall = new T.PerspectiveCamera()
  const aperture = new T.Mesh(
    new T.PlaneGeometry(gate.half * 2, gate.height),
    new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }),
  )
  aperture.position.set(0, gate.terrace + gate.height / 2, gate.north)
  const opening = new T.Box3(
    new T.Vector3(-gate.half, gate.terrace, gate.north - 0.2),
    new T.Vector3(gate.half, gate.terrace + gate.height, gate.north + 0.2),
  )
  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  // Clip at the back of the 1.1 m recess, not at the walk line. The
  // cloak, heels and wand may still straddle the sill in chase view.
  const reveal = 0.99
  const cut = new T.Plane(new T.Vector3(0, 0, 1), -gate.north + reveal)
  const plane = new T.Plane(),
    corner = new T.Vector4(),
    row = new T.Vector4()
  let fromHall, room
  function align(view, pilot) {
    if (!gateOpening(pilot)) return false
    outdoor.copy(view, false)
    if (pilot.court) {
      outdoor.position.z -= offsetZ
      outdoor.position.y += gate.terrace
    }
    outdoor.updateMatrixWorld()
    const eye = outdoor.position
    fromHall =
      eye.z < gate.north + 0.095 &&
      (pilot.court || (Math.abs(eye.x) < gate.half && eye.y < gate.terrace + gate.height))
    if (
      fromHall === !!pilot.court &&
      !frustum
        .setFromProjectionMatrix(
          clip.multiplyMatrices(outdoor.projectionMatrix, outdoor.matrixWorldInverse),
        )
        .intersectsBox(opening)
    )
      return false
    hall.copy(outdoor, false)
    hall.position.z += offsetZ
    hall.position.y -= gate.terrace
    hall.updateMatrixWorld()
    return true
  }

  // Oblique near plane for the valley seen from the hall. Keep the shell
  // behind the jambs out of the view, without clipping distant hills or
  // creating a second set of shader variants for every outside material.
  function clipExterior() {
    if (outdoor.position.z >= gate.north - reveal - 0.09) return
    plane.copy(cut).applyMatrix4(outdoor.matrixWorldInverse)
    const { x, y, z } = plane.normal
    row.set(x, y, z, plane.constant)
    corner.set(Math.sign(x), Math.sign(y), 1, 1).applyMatrix4(outdoor.projectionMatrixInverse)
    const extent = row.dot(corner)
    if (extent < 1e-5) return
    row.multiplyScalar(2 / extent)
    const m = outdoor.projectionMatrix.elements
    m[2] = row.x
    m[6] = row.y
    m[10] = row.z + 1
    m[14] = row.w
    outdoor.projectionMatrixInverse.copy(outdoor.projectionMatrix).invert()
  }

  function draw() {
    const auto = renderer.autoClear,
      background = room.background
    try {
      if (fromHall) {
        clipExterior()
        renderer.render(valley, outdoor)
      } else renderer.render(room, hall)
      renderer.autoClear = false
      renderer.clearDepth()
      if (fromHall) {
        // The nave is closed except for the south arch.
        room.background = null
        renderer.render(room, hall)
      } else {
        // Preserve only the colour behind the opening. Everything nearer
        // (including the moving leaves and the hero) still depth-tests.
        renderer.render(aperture, outdoor)
        renderer.render(valley, outdoor)
      }
    } finally {
      renderer.autoClear = auto
      room.background = background
    }
  }
  function render(interior, dusk, time) {
    room = interior
    light.render(
      fromHall ? room : valley,
      fromHall ? hall : outdoor,
      fromHall ? null : sun,
      dusk,
      time,
      draw,
      T.MathUtils.smoothstep(outdoor.position.z - gate.north, 0.1, 5),
    )
  }
  return { align, render, outdoor, hall }
}

// Let the third-person and photo booms follow the same path as the pilot.
// A sweep still hits the jambs, ceiling and side furniture normally.
export function gateCamera(p, x, y, z) {
  if (!gateOpening(p)) return
  const localZ = p.court ? z : z + offsetZ
  const localY = p.court ? y : y - gate.terrace
  if (Math.abs(localZ - gate.south) > 6 || Math.abs(x) > gate.half + 0.5) return
  if (
    localZ > gate.south - 0.45 &&
    localY < gate.height + 0.2 &&
    touchesLeaf(x, localZ - offsetZ, leafAngle(p), 0.19)
  )
    return true
  if (
    Math.abs(localZ - gate.south) < 0.65 &&
    (Math.abs(x) > gate.half - 0.28 || localY > gate.height - 0.37)
  )
    return true
  if (Math.abs(x) < gate.half - 0.28 && localY < gate.height - 0.37) return localY < 0.06
}
