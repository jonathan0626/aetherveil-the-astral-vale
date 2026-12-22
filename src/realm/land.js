import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { prng, heightAt, pathDistance, noise, ease, mix, isClear } from './valley.js'

function mineral() {
  const size = 512,
    random = prng(28191)
  const bytes = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        z = j / size,
        k = 4 * (j * size + i)
      const a = noise(x * 128, z * 128)
      const b = noise(x * 26, z * 26)
      const fine = random() ** 3
      const v = 148 + 46 * a + 18 * b + 36 * fine
      bytes[k] = v + 5 * b
      bytes[k + 1] = v
      bytes[k + 2] = v - 10 * a
      bytes[k + 3] = 255
    }
  const tex = new T.DataTexture(bytes, size, size)
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function terrain(scene, low) {
  // Independent chunks allow the frustum to skip the far side of the valley.
  const tex = mineral()
  const soil = new T.MeshStandardMaterial({
    vertexColors: true,
    map: tex,
    bumpMap: tex,
    bumpScale: 0.135,
    roughness: 0.94,
  })
  const turf = new T.Color(0x31594b),
    sunny = new T.Color(0x94a550),
    rock = new T.Color(0x615865)
  const clay = new T.Color(0xb6a181),
    shore = new T.Color(0xbdb199)
  const c = new T.Color()
  const n = low ? 34 : 48,
    size = 72
  for (let a = -4; a < 4; a++)
    for (let b = -4; b < 4; b++) {
      const geom = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2)
      const { position, uv } = geom.attributes
      const colors = new Float32Array(position.count * 3)
      geom.translate((a + 0.5) * size, 0, (b + 0.5) * size)
      for (let k = 0; k < position.count; k++) {
        const x = position.getX(k),
          z = position.getZ(k)
        const y = heightAt(x, z)
        position.setY(k, y)
        uv.setXY(k, (x + y * 0.49) / 6, (z + y * 0.36) / 6)
        const trail = pathDistance(x, z)
        const slope = Math.hypot(heightAt(x + 0.9, z) - y, heightAt(x, z + 0.9) - y)
        c.copy(turf)
          .lerp(sunny, 0.44 + 0.48 * noise(x / 12, z / 12))
          .lerp(rock, ease(0.34, 0.9, slope))
          .lerp(shore, 1 - ease(0.45, 2.25, y))
          .lerp(clay, 1 - ease(1.25, 2.65, trail + 0.22 * noise(x, z)))
          .multiplyScalar(1.13 + 0.27 * noise(x * 0.41, z * 0.41) + 0.27 * noise(x / 47, z / 47))
        c.toArray(colors, 3 * k)
      }
      geom.setAttribute('color', new T.BufferAttribute(colors, 3))
      geom.computeVertexNormals()
      const chunk = new T.Mesh(geom, soil)
      chunk.receiveShadow = true
      scene.add(chunk)
    }
}

function peaks(scene, low) {
  // Radial mountain ranges with ridged silhouettes and lee-side snow pockets.
  for (let ring = 0; ring < 2; ring++) {
    const columns = low ? 420 : 808,
      rows = low ? 24 : 56
    const geo = new T.PlaneGeometry(1, 1, columns, rows)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const c = new T.Color(),
      shale = new T.Color(0x514966),
      flint = new T.Color(0x817a98)
    const snow = new T.Color(0xece0ec)
    for (let i = 0; i <= columns; i++) {
      const a = ((i % columns) / columns) * Math.PI * 2
      const dx = Math.sin(a),
        dz = Math.cos(a)
      const crag = (k) => noise(dx * k + ring * 16.7, dz * k)
      const uplift = 0.5 + 0.5 * crag(6)
      const peak = (ring ? 150 : 64) + uplift * 88 + crag(21) * 41 + crag(66) * 14 + crag(143) * 7
      for (let j = 0; j <= rows; j++) {
        const f = j / rows,
          k = j * (columns + 1) + i
        const r = (ring ? 735 : 490) - f * (ring ? 345 : 241) + crag(11) * 39 + crag(39) * 16
        const x = dx * r,
          z = dz * r
        const rough = Math.abs(noise(x / 23, z / 23)) * 0.64 + Math.abs(noise(x / 9, z / 9)) * 0.36
        const ridge = Math.abs(noise((dx + dz * 0.4) * 70 + f * 3, (dz - dx * 0.3) * 78 + f * 4))
        const h = mix(peak, -18, f) + 19 * (rough - 0.38) + 6 * noise(x / 4, z / 4) - 29 * ridge
        pos.setXYZ(k, x, h, z)
        c.copy(shale)
          .lerp(flint, rough)
          .lerp(snow, ease(91, 107, h + 51 * rough - 16 * crag(82) - 35 * ridge))
          .multiplyScalar(0.85 + 0.26 * noise(x / 7, z / 8) - 0.5 * ridge)
        c.toArray(colors, k * 3)
      }
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const range = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    )
    scene.add(range)
  }
}

function lake(scene, low) {
  // A smoothly varying normal field for Water's four scrolling wave layers.
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < 256; i++)
    for (let j = 0; j < 256; j++) {
      const x = i / 2,
        z = j / 2,
        k = (i + j * 256) * 4
      pixels[k] = 128 + 28 * (noise(x + 0.3, z) - noise(x - 0.3, z))
      pixels[k + 1] = 128 + 34 * (noise(x, z + 0.3) - noise(x, z - 0.3))
      pixels[k + 2] = 251
      pixels[k + 3] = 255
    }
  const map = new T.DataTexture(pixels, 256, 256)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const water = new Water(new T.PlaneGeometry(170, 116), {
    textureWidth: low ? 256 : 640,
    textureHeight: low ? 160 : 400,
    sunDirection: new T.Vector3(-0.56, 0.69, 0.45).normalize(),
    sunColor: 0x748aa0,
    waterColor: 0x074962,
    waterNormals: map,
    distortionScale: 2.4,
    fog: true,
  })
  water.rotation.x = -Math.PI / 2
  water.material.uniforms.size.value = 1.23
  const light = new T.Color(0x73879c),
    night = new T.Color(0x263651)
  // Tint grazing reflections with the lake's blue absorption.
  water.material.fragmentShader = water.material.fragmentShader.replace(
    'vec3( 0.1 ) + reflectionSample * 0.9',
    'vec3(0.002,0.011,0.026) + reflectionSample * vec3(.57,.76,.90)',
  )
  const draw = water.onBeforeRender
  let last = -1,
    stamp = 0
  water.onBeforeRender = function (...args) {
    if (stamp - last > (low ? 0.18 : 0.046)) {
      last = stamp
      draw.apply(this, args)
    }
  }
  scene.add(water)
  return (t, dusk) => {
    stamp = t
    water.material.uniforms.sunColor.value.lerpColors(light, night, dusk)
    water.material.uniforms.time.value = t * 0.44
  }
}
export function landscape(scene, low) {
  terrain(scene, low)
  peaks(scene, low)
  const ripples = lake(scene, low)
  const random = prng(6211)
  const boulders = []
  for (let i = 0; i < 950; i++) {
    const a = random() * 6.283,
      d = 52 + random() * 200
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d,
      h = heightAt(x, z)
    if (h < -0.75 || isClear(x, z, 2)) continue
    boulders.push([x, h, z, random() ** 2 * 2.4 + 0.17])
  }
  const rocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.93, flatShading: true }),
    boulders.length,
  )
  const item = new T.Object3D()
  const solids = []
  boulders.forEach(([x, y, z, r], i) => {
    item.position.set(x, y - 0.1 * r, z)
    item.scale.set(r, r * 0.8, r * 1.3)
    item.rotation.set(random(), random() * 4, random())
    item.updateMatrix()
    rocks.setMatrixAt(i, item.matrix)
    rocks.setColorAt(i, new T.Color(0x817775).multiplyScalar(0.6 + random() * 0.7))
    if (r > 0.61) solids.push({ x, z, r: r * 0.92, top: y + r * 0.83 })
  })
  rocks.castShadow = rocks.receiveShadow = true
  scene.add(rocks)
  return { update: ripples, solids }
}
