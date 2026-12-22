import * as T from 'three'
import { assembleStatic } from './static-batch.js'

const { PI, sin, cos } = Math
const gold = 0xffb752,
  brass = 0xc47736,
  light = 0xffdf93,
  shadow = 0x793521
const night = 0x101629,
  wood = 0x234068,
  enamel = 0x19618a,
  gem = 0x41ecff
const hingeY = 0.614,
  hingeZ = -0.424

// Build in the closed position. Only the lid has a different pivot, along
// the back edge. The latch rises with it, exposing a hollow, velvet-lined box.
function craft() {
  const base = [],
    lid = [],
    lock = []
  const cube = new T.BoxGeometry()
  const diamond = new T.OctahedronGeometry()
  const arch = new T.CylinderGeometry(1, 1, 1, 16, 1, false, 0, PI).rotateZ(PI / 2)
  const pose = new T.Object3D()
  function add(parts, g, tint, x, y, z, w, h, d, turn = 0, yaw = 0) {
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.rotation.set(0, yaw, turn)
    pose.updateMatrix()
    parts.push({ g, matrix: pose.matrix.clone(), color: new T.Color(tint) })
  }
  const box = (parts, ...args) => add(parts, cube, ...args)
  const stone = (parts, ...args) => add(parts, diamond, ...args)
  function frame(parts, y, w, h, d, color) {
    for (const side of [-1, 1]) {
      box(parts, color, 0, y, side * (d / 2 - 0.037), w, h, 0.074)
      box(parts, color, side * (w / 2 - 0.037), y, 0, 0.074, h, d - 0.148)
    }
  }
  box(base, night, 0, 0.032, 0, 1.32, 0.23, 0.76)
  frame(base, 0.332, 1.32, 0.5, 0.79, night)
  frame(base, 0.09, 1.42, 0.075, 0.87, brass)
  frame(base, 0.13, 1.394, 0.018, 0.854, light)
  frame(base, 0.547, 1.364, 0.066, 0.84, brass)
  frame(base, 0.578, 1.394, 0.017, 0.861, light)
  for (let j = 0; j < 3; j++)
    frame(base, 0.202 + j * 0.124, 1.344, 0.117, 0.811, j === 1 ? wood : 0x203457)

  // Barrel vault and gilded straps. Rivets sit on the ellipse normal.
  add(lid, arch, wood, 0, hingeY, 0, 1.34, 0.37, 0.413)
  box(lid, night, 0, hingeY, 0, 1.422, 0.047, 0.82)
  box(lid, brass, 0, hingeY + 0.021, 0, 1.389, 0.045, 0.863)
  box(lid, light, 0, hingeY + 0.046, 0, 1.397, 0.012, 0.87)
  const handle = new T.TorusGeometry(0.108, 0.019, 6, 16, PI)
  const eye = new T.TorusGeometry(0.14, 0.013, 6, 22)
  const arc = new T.TorusGeometry(0.14, 0.004, 4, 16, PI)
  const compass = eye.clone().rotateX(-PI / 2)
  add(lid, compass, brass, 0, 0.59, 0, 1.4, 0.66, 1.4)
  for (const t of [0, PI / 2]) stone(lid, gold, 0, 0.588, 0, 0.242, 0.01, 0.056, 0, t)
  stone(lid, gem, 0, 0.581, 0, 0.061, 0.016, 0.061)
  for (const side of [-1, 1]) {
    box(lid, brass, 0, 0.59, side * 0.346, 1.305, 0.01, 0.015)
    box(lid, brass, side * 0.645, 0.59, 0, 0.015, 0.01, 0.705)
    for (const f of [-1, 1]) {
      box(base, brass, side * 0.659, 0.071, f * 0.37, 0.151, 0.15, 0.15)
      box(base, brass, side * 0.69, 0.318, f * 0.348, 0.056, 0.445, 0.094)
      box(base, light, side * 0.716, 0.318, f * 0.348, 0.009, 0.46, 0.018)
      stone(lid, brass, side * 0.5, 0.59, f * 0.21, 0.079, 0.008, 0.026)
      stone(lid, brass, side * 0.5, 0.59, f * 0.21, 0.026, 0.008, 0.079)
    }
    // Plank seams follow the crown's curved surface.
    for (const t of [0.36, 0.85, 1.27]) {
      box(lid, night, 0, hingeY + 0.37 * sin(t), side * 0.413 * cos(t), 1.327, 0.008, 0.014)
    }
    for (const x of [0.435, 0.66]) {
      const a = side * x
      for (const f of [-1, 1]) {
        box(base, shadow, a, 0.316, f * 0.402, 0.11, 0.456, 0.043)
        box(base, brass, a, 0.318, f * 0.432, 0.096, 0.46, 0.025)
        box(base, gold, a, 0.318, f * 0.443, 0.051, 0.46, 0.013)
        for (const y of [0.185, 0.318, 0.456])
          stone(base, light, a, y, f * 0.451, 0.028, 0.03, 0.016)
      }
      add(lid, arch, brass, a, hingeY, 0, 0.097, 0.39, 0.433)
      add(lid, arch, gold, a, hingeY, 0, 0.047, 0.397, 0.443)
      for (let i = 1; i < 10; i++) {
        const t = (i * PI) / 10
        stone(
          lid,
          i % 2 ? light : shadow,
          a,
          hingeY + 0.397 * sin(t),
          0.441 * cos(t),
          0.019,
          0.023,
          0.023,
        )
      }
    }
    // Ring pulls and a celestial compass on both barrel ends.
    add(base, handle, gold, side * 0.709, 0.378, 0, 1, 1, 1, PI, PI / 2)
    for (const f of [-1, 1]) stone(base, light, side * 0.704, 0.38, f * 0.108, 0.038, 0.04, 0.04)
    add(lid, arch, wood, side * 0.708, hingeY + 0.038, 0, 0.01, 0.316, 0.379)
    add(lid, arc, gold, side * 0.716, hingeY + 0.058, 0, 2.43, 1.91, 1.6, 0, PI / 2)
    add(lid, eye, gold, side * 0.716, 0.775, 0, 0.72, 0.72, 0.72, 0, PI / 2)
    stone(lid, light, side * 0.724, 0.761, 0, 0.021, 0.126, 0.044)
    stone(lid, light, side * 0.724, 0.761, 0, 0.021, 0.044, 0.126)
    stone(lid, gem, side * 0.742, 0.761, 0, 0.027, 0.058, 0.048)
    // Mirrored scrolls grow out of the central clasp.
    for (const sign of [-1, 1]) {
      const points = [
        [0.11, 0],
        [0.185, 0.043],
        [0.254, 0.101],
        [0.347, 0.097],
        [0.37, 0.039],
        [0.328, 0.023],
        [0.312, 0.052],
      ]
      const curl = new T.CatmullRomCurve3(
        points.map(([x, y]) => new T.Vector3(x * side, 0.332 + sign * y, 0.423)),
      )
      add(base, new T.TubeGeometry(curl, 15, 0.008, 4), gold, 0, 0, 0, 1, 1, 1)
    }
    stone(base, gem, side * 0.275, 0.332, 0.422, 0.042, 0.027, 0.018)
    for (let i = 0; i < 3; i++) {
      const x = side * (0.133 + i * 0.093)
      stone(lid, gold, x, 0.852, 0.322, 0.043, 0.052 + i * 0.01, 0.023, -side * 0.76)
    }
  }
  // A star on the crown is visible from overhead when flying.
  for (const t of [0, PI / 2]) stone(lid, gold, 0, 0.993, 0, 0.263, 0.047, 0.081, 0, t)
  add(lid, compass, brass, 0, 0.973, 0, 1.24, 0.91, 1.24)
  stone(lid, gem, 0, 1.021, 0, 0.095, 0.058, 0.095)
  add(lid, eye, gold, 0, 0.535, 0.456, 1, 1, 1)
  for (const [z, r, c] of [
    [0.462, 0.192, brass],
    [0.47, 0.166, light],
    [0.479, 0.146, night],
  ]) {
    box(lid, c, 0, 0.535, z, r, r, 0.03, PI / 4)
  }
  stone(lid, enamel, 0, 0.535, 0.509, 0.108, 0.165, 0.046)
  stone(lid, gem, 0, 0.535, 0.529, 0.069, 0.119, 0.047)
  stone(lid, 0xffffff, -0.017, 0.58, 0.568, 0.019, 0.046, 0.013)
  add(lock, handle, light, 0, 0.57, 0.59, 0.74, 0.86, 1.18)
  box(lock, brass, 0, 0.486, 0.596, 0.225, 0.194, 0.07)
  box(lock, gold, 0, 0.486, 0.633, 0.202, 0.168, 0.021)
  stone(lock, night, 0, 0.509, 0.65, 0.048, 0.048, 0.019)
  box(lock, night, 0, 0.466, 0.653, 0.035, 0.061, 0.012)
  const top = assembleStatic(lid)
  top.translate(0, -hingeY, -hingeZ)
  return [assembleStatic(base), top, assembleStatic(lock)]
}

// Pewter, bronze, platinum, rose gold and gold surround the tier's enamel.
// Both tints are instance attributes, so all finishes share one material.
const finishes = {
  common: 0x92908a,
  uncommon: 0xd4966b,
  rare: 0xe0f1ff,
  epic: 0xffb8ad,
  legendary: 0xffc452,
}
function metal() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.43, roughness: 0.31 })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 enamelTint, trimTint;\nvarying float crystal;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
      crystal = step(.61, vColor.b) * step(vColor.r, .75);
      if (vColor.r > vColor.b) {
        vColor.rgb = mix(vColor.rgb, trimTint * vColor.r, .86);
      } else if (vColor.b > vColor.r) {
        vColor.rgb = mix(vColor.rgb, enamelTint * vColor.b, .68 + .32 * crystal);
      }`,
      )
    shader.fragmentShader =
      'varying float crystal;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float shine=pow(max(0.,dot(normal,normalize(vec3(-.55,.65,.5)))),10.);
      float grazing = pow(max(0.,1.-abs(normal.z)),3.);
      outgoingLight += diffuseColor.rgb*(.26 + 1.12*shine + crystal*(.31+1.5*max(0.,normal.y)));
      outgoingLight += vec3(.047,.084,.18)*grazing;
      #include <opaque_fragment>`,
      )
  }
  return m
}

// The sun's shadow map is baked once. A soft contact patch also grounds
// the box on low graphics and on the lake, without re-baking on lid motion.
function contact(max) {
  const g = new T.PlaneGeometry(2.39, 1.72, 10, 8)
  const uv = g.attributes.uv
  const rgba = new T.BufferAttribute(new Uint8Array(uv.count * 4), 4, true)
  for (let i = 0; i < uv.count; i++) {
    const x = 2 * uv.getX(i) - 1,
      y = 2 * uv.getY(i) - 1
    rgba.setXYZW(i, 0, 0, 0, 0.74 * Math.max(0, 1 - 1.3 * (x ** 4 + y ** 4)) ** 2)
  }
  g.setAttribute('color', rgba)
  g.rotateX(-PI / 2).translate(0, 0.011, 0)
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  return new T.InstancedMesh(g, m, max)
}

// One batch of camera-facing quads carries the glints, locator and opening burst.
function glints() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 local;
      varying vec3 tint;
      void main(){
        vec4 center = modelViewMatrix * instanceMatrix[3];
        center.xy += position.xy * vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        local = position.xy * 2.;
        tint = instanceColor;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 local;
      varying vec3 tint;
      void main(){
        float r = length(local);
        float flare = pow(max(0.,1.-r-abs(local.x*local.y)*18.),2.);
        gl_FragColor = vec4(tint,flare + .34*pow(max(0.,1.-r),3.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

const burst = 0.96
export function chestArt(engine, chests, opened = new Set()) {
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  // Never build colliders or allocate instance slots for previously claimed loot.
  const active = chests
    .filter((c) => !opened.has(c.id))
    .map((chest, phase) => {
      const { x, y, z } = chest
      const solid = { x, z, r: 0.59, bottom: y, top: y + 1.02 }
      engine.world.add(solid)
      const tint = new T.Color(chest.hue)
      const trim = new T.Color(finishes[chest.tier])
      return { chest, solid, phase, age: null, tint, trim }
    })
  let art = active.length ? batches(engine, active.length, motion) : null
  function open(id) {
    const entry = active.find((e) => e.chest.id === id)
    if (!entry || entry.age !== null) return
    engine.world.remove(entry.solid)
    entry.age = motion ? 0 : burst
  }
  function update(dt, p, victories) {
    if (!art) return
    art.draw(dt, p, victories, active)
    if (!active.length) {
      art.dispose()
      art = null
    }
  }
  return { update, open }
}

function batches(engine, max, motion) {
  const count = engine.low ? 9 : 17
  const material = metal()
  const banks = craft().map((g) => {
    for (const name of ['enamelTint', 'trimTint']) {
      const tint = new T.InstancedBufferAttribute(new Uint8Array(3 * max), 3, true)
      g.setAttribute(name, tint.setUsage(T.DynamicDrawUsage))
    }
    return new T.InstancedMesh(g, material, max)
  })
  const [boxes, lids, locks] = banks
  const stars = new T.InstancedMesh(new T.PlaneGeometry(), glints(), max * (count + 2))
  const shades = contact(max)
  banks.push(stars, shades)
  for (const model of banks) {
    model.visible = model.frustumCulled = false
    model.instanceMatrix.setUsage(T.DynamicDrawUsage)
    engine.scene.add(model)
  }
  const pose = new T.Object3D(),
    matrix = new T.Matrix4(),
    pivot = new T.Matrix4()
  const color = new T.Color()
  const white = new T.Color(0xffffff)
  function place(model, transform, { tint, trim }) {
    model.geometry.attributes.enamelTint.setXYZ(model.count, tint.r, tint.g, tint.b)
    model.geometry.attributes.trimTint.setXYZ(model.count, trim.r, trim.g, trim.b)
    model.setMatrixAt(model.count++, transform)
  }
  function spark(tint, power, x, y, z, w, h) {
    matrix.makeScale(w, h, 1).setPosition(x, y, z)
    stars.setColorAt(stars.count, color.copy(tint).multiplyScalar(power))
    stars.setMatrixAt(stars.count++, matrix)
  }
  let time = 0
  function draw(dt, p, victories, active) {
    time += dt
    for (const m of banks) m.count = 0
    for (let i = active.length - 1; i >= 0; i--) {
      const entry = active[i]
      const found = entry.age !== null
      if (found) entry.age += dt
      if (found && entry.age >= burst) {
        active.splice(i, 1)
        continue
      }
      const { age, phase, chest, tint } = entry
      const { x, y, z, yaw = 0, gate } = chest
      const dist = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2
      if (dist > 72 ** 2) continue
      const locked = gate && !victories.has(gate)
      if ((!found || age < 0.5) && dist < (engine.low ? 29 : 42) ** 2) {
        // Fold into the flash as the lid rises. Only the sparks outlive the box.
        const fold = found ? Math.max(0, (age - 0.22) / 0.28) ** 2 : 0
        pose.position.set(x, y + fold * 0.65, z)
        pose.rotation.y = yaw
        pose.scale.setScalar(1 - fold)
        pose.updateMatrix()
        place(boxes, pose.matrix, entry)
        if (!fold) shades.setMatrixAt(shades.count++, pose.matrix)
        if (!found && locked) place(locks, pose.matrix, entry)
        const t = found ? Math.min(1, age / 0.38) : 0
        const angle = -1.82 * (1 - (1 - t) ** 3)
        pivot.makeRotationX(angle).setPosition(0, hingeY, hingeZ)
        place(lids, matrix.multiplyMatrices(pose.matrix, pivot), entry)
      }
      if (!found) {
        const pulse = motion ? sin(time * 2.35 + phase) : 0
        const size = (0.44 + 0.036 * pulse) * Math.max(1, Math.sqrt(dist) / 10)
        spark(tint, 2.4, x, y + 1.54 + 0.05 * pulse, z, size * 0.74, size * 1.28)
        spark(tint, 0.47, x, y + 1.16, z, 0.51, 1.93)
      } else {
        spark(tint, 4.5 * sin((PI * age) / burst), x, y + 0.66, z, 2.46, 3.24)
      }
      if (!motion || dist > 23 ** 2) continue
      for (let j = 0; j < count; j++) {
        const t = found ? age / burst : (time * 0.38 + j * 0.618) % 1
        const a = j * 2.4 + t * 1.34
        const r = found ? 0.21 + 1.07 * t : 0.63 - 0.24 * t
        const h = found ? 0.56 + t * (3.1 + sin(j)) - 2 * t * t : 0.61 + t * 1.13
        const w = (found ? 0.22 : 0.086) * sin(PI * t) * (0.83 + 0.31 * cos(6 * time + j))
        spark(
          j % 3 ? tint : white,
          2.3,
          x + r * cos(a),
          y + h,
          z + r * 0.69 * sin(a),
          w,
          w * 1.62,
        )
      }
    }
    for (const m of banks) {
      m.visible = m.count > 0
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      if (m === stars) m.instanceColor.needsUpdate = true
      else if (m !== shades) {
        m.geometry.attributes.enamelTint.needsUpdate = true
        m.geometry.attributes.trimTint.needsUpdate = true
      }
    }
  }
  function dispose() {
    for (const m of banks) {
      m.removeFromParent()
      m.dispose()
      m.geometry.dispose()
    }
    material.dispose()
    stars.material.dispose()
    shades.material.dispose()
  }
  return { draw, dispose }
}
