import * as T from 'three'
import { heightAt, noise, pathDistance, prng } from './valley.js'

const tau = 2 * Math.PI

// Wind-polished ice broken by branching seams. Reuse the same grain in
// close-ups of the facets and the frozen pool at the foot of the altar.
function icePlate(random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')
  const pixels = g.createImageData(512, 512)
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const i = 4 * (x + 512 * y)
      const swirl = noise(x / 44, y / 30)
      const v = 63 + 35 * swirl + 26 * noise(x / 9, y / 15) + 13 * noise(x / 2, y / 3)
      pixels.data[i] = v + 27 * random()
      pixels.data[i + 1] = 18 + 21 * random()
      pixels.data[i + 2] = random() > 0.996 ? 255 : 0
      pixels.data[i + 3] = 255
    }
  }
  g.putImageData(pixels, 0, 0)
  function crack(x, y, a, d, depth) {
    g.lineWidth = depth * 0.45
    g.strokeStyle = depth === 3 ? '#bcffea' : '#99b491'
    for (let i = 0; i < 9; i++) {
      a += (random() - 0.5) * 1.13
      const u = x + Math.cos(a) * d
      const v = y + Math.sin(a) * d
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
      if (depth > 1 && i % 3 === 1) crack(u, v, a + (i % 2 ? 1 : -1), d * 0.37, depth - 1)
      x = u
      y = v
    }
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      r = 55 + random() * 111
    crack(256 + r * Math.cos(a), 256 + r * Math.sin(a), a + random(), 18, 3)
  }
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

function pool(site, map) {
  const geo = new T.PlaneGeometry(30, 30, 42, 42).rotateX(-Math.PI / 2)
  const points = geo.attributes.position
  const colors = []
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i)
    const r = Math.hypot(x, z)
    const slope = noise(x / 2.3, z / 2.3)
    const snow = T.MathUtils.smoothstep(r + 2 * slope, 3, 9)
    const lift = 0.032 + snow * (0.19 + 0.11 * slope)
    const edge = Math.max(0, r - 12 + slope)
    points.setY(i, heightAt(x + site.x, z + site.z) - site.y + lift - edge * 0.57)
    colors.push(0.09 + 0.7 * snow, 0.31 + 0.58 * snow, 0.49 + 0.5 * snow)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const ice = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.38 })
  ice.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      vec3 iceVeins = texture2D(map,vMapUv).rgb;
      diffuseColor.rgb *= .55 + 1.35 * iceVeins.r;
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      outgoingLight += vec3(.18,.9,1.4) * smoothstep(.2,.99,iceVeins.g)
        + diffuseColor.rgb * .2 + iceVeins.b * .15;
      #include <opaque_fragment>
    `,
      )
  }
  const floor = new T.Mesh(geo, ice)
  floor.receiveShadow = true
  return floor
}

// View-dependent glints and a second, displaced vein sample give the
// facets apparent depth without extra refraction passes on mobile.
function facets(map, time) {
  const material = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.iceTime = time
    shader.fragmentShader =
      'uniform float iceTime;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 brittle = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= .42 + brittle.r;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 ray = reflect(-normalize(vViewPosition),normal);
        vec3 inner = texture2D(map, vMapUv * .83 + .042 * ray.xy).rgb;
        float rim = pow(1. - clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        float stria = sin(vMapUv.y * 58. + 3.5 * inner.r + ray.y * 3.);
        float blink = .67 + .3 * sin(iceTime * 1.37 + 15. * vMapUv.y);
        vec3 water = vec3(.095,.68,1.19);
        outgoingLight += diffuseColor.rgb * (.26 + inner.r * .92 + .12 * stria);
        outgoingLight += water * (rim * .72 + .51 * inner.g * blink + .28 * brittle.g);
        outgoingLight += vec3(.78,.93,1.) * (pow(max(ray.y,0.),6.) * .74 + brittle.b * blink);
        #include <opaque_fragment>
      `,
        )
  }
  return material
}

export function frost(scene, texture, site, low) {
  const group = new T.Group()
  group.position.set(site.x, site.y, site.z)
  scene.add(group)
  const random = prng(57013)
  const map = icePlate(random)
  const time = { value: 0 }
  group.add(pool(site, map))
  const positions = [],
    colors = [],
    uvs = [],
    points = [],
    solids = []
  function shard(x, z, r, h, tilt, lean, baseY = 0) {
    const phase = random() * tau
    const tint = new T.Color([0x3693cd, 0x5784de, 0x4ac8ef, 0x7b8add][Math.floor(random() * 4)])
    const count = 6
    // A natural prism has shoulders of different heights, then a second
    // transition at the tip where it fractures across the growth axis.
    const profile =
      h < 0
        ? [
            [0.42, 1.12],
            [0.22 * h, 0.92],
            [0.64 * h, 0.54],
            [0.88 * h, 0.17],
            [h, 0],
          ]
        : [
            [-0.48, 1.13],
            [0.14 * h, 1],
            [0.72 * h, 0.87],
            [0.88 * h, 0.51],
            [h, 0],
          ]
    const rings = profile.map(([y, w], k) =>
      Array.from({ length: count }, (_, j) => {
        const a = phase + (tau * j) / count
        const height = y + (k === 2 || k === 3 ? (random() - 0.5) * 0.16 * h : 0)
        const f = height / h
        return [
          x + r * w * Math.cos(a) + f * tilt,
          height + baseY,
          z + r * w * Math.sin(a) + f * lean,
        ]
      }),
    )
    for (let j = 0; j < count; j++) {
      const next = (j + 1) % count
      const base = random()
      const intensity = 0.23 + random() * 0.75
      for (let k = 0; k < 4; k++) {
        for (const idx of [0, 2, 1, 2, 3, 1]) {
          const level = k + (idx >> 1)
          const v = rings[level][idx % 2 ? next : j]
          positions.push(...v)
          uvs.push(base + (idx % 2) * 0.34, v[1] * 0.126)
          const shade = [0.42, 1.04, 0.52, 1.34, 1.88][level] * intensity
          colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
        }
      }
    }
    if (h > 1) points.push(...rings[4][0])
  }
  for (let j = 0; j < 28; j++) {
    const a = (tau * j) / 28
    const d = 9.8 + 2.2 * random()
    const x = d * Math.sin(a),
      z = d * Math.cos(a)
    const X = site.x + x,
      Z = site.z + z
    const r = 0.93 + random() * 0.77
    if (pathDistance(X, Z) < r + 2.7 || (z > 0 && Math.abs(x) < 5)) continue
    const h = 4.3 + random() ** 2 * 10 + Math.max(0, -z) * 0.66
    const tilt = -0.14 * x,
      lean = -0.14 * z
    shard(x, z, r, h, tilt, lean)
    solids.push({ x: X, z: Z, r: r + 0.32, top: site.y + h })
    for (let i = 0; i < (low ? 6 : 11); i++) {
      const b = i * 2.4,
        u = Math.cos(b),
        v = Math.sin(b)
      const size = random() ** 2
      shard(
        x + u * r,
        z + v * r,
        0.16 + 0.54 * size,
        0.46 + size * h * 0.43,
        u * (0.35 + size),
        v * (0.35 + size),
      )
    }
  }
  // Cross the north-west trail with a fan of interlocked crystals. The
  // hanging teeth and the span both have clearance for travellers below.
  for (let i = -6; i <= 6; i++) {
    const x = -6.7 + i * 0.72,
      z = -8 - i * 0.61,
      y = 8.4 - i * i * 0.085
    const crown = 1.4 + random() * 2.2
    const fang = 1.5 + random() * 1.65
    const pillar = Math.abs(i) >= 5
    if (pillar) shard(x, z, 1.19, y + 0.4, -i * 0.097, i * 0.08)
    shard(x, z, 1.13, crown, random() - 0.5, random() - 0.5, y)
    shard(x, z, 1, -fang, 0.17, -0.25, y)
    for (let j = 0; j < 4; j++) {
      const k = random() * 2 - 1
      shard(x + k * 0.88, z + k * 1.02, 0.26, -fang * random() - 0.36, 0.03, 0.03, y)
    }
    solids.push({
      x: x + site.x,
      z: z + site.z,
      r: 1.08,
      bottom: site.y + (pillar ? 0 : y - fang - 0.4),
      top: site.y + y + crown,
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  const ice = new T.Mesh(geometry, facets(map, time))
  ice.castShadow = ice.receiveShadow = true
  group.add(ice)

  const sparkles = new T.BufferGeometry()
  sparkles.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const sparkle = new T.PointsMaterial({
    map: texture,
    color: 0x8afaff,
    size: 1.24,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  group.add(new T.Points(sparkles, sparkle))
  return {
    solids,
    update(t) {
      time.value = t
      sparkle.opacity = 0.46 + 0.14 * Math.sin(t * 1.8)
    },
  }
}
