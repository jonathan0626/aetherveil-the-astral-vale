import * as T from 'three'
import { ease, mix, surface } from './valley.js'

const step = 0.4,
  samples = 30,
  spacing = 2.8,
  span = 1.92
const arrival = {
  den: 4.8,
  tune: 4.8,
  mote: 3,
  chime: 2.85,
  fly: 3.6,
  nova: 5.5,
  bloom: 5.5,
  path: 2,
}

// Each little comet has a golden four-point head, a trail in its spirit's
// colour and a few fireflies drifting free. All share one depth-tested draw.
export function starlight({ scene, world, low }) {
  const tail = low ? 7 : 12,
    flies = low ? 3 : 6
  const capacity = Math.ceil((samples * step + span) / spacing) * (tail + flies)
  const data = new T.InstancedInterleavedBuffer(new Float32Array(capacity * 9), 9)
  data.setUsage(T.DynamicDrawUsage)
  const spark = new T.InterleavedBufferAttribute(data, 4, 0)
  const glow = new T.InterleavedBufferAttribute(data, 2, 4)
  const link = new T.InterleavedBufferAttribute(data, 3, 6)
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  geometry.setAttribute('spark', spark)
  geometry.setAttribute('glow', glow)
  geometry.setAttribute('link', link)
  geometry.instanceCount = 0
  geometry.boundingSphere = new T.Sphere()
  const tint = new T.Color()
  const material = new T.ShaderMaterial({
    uniforms: { tint: { value: tint } },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    vertexShader: `
      attribute vec4 spark;
      attribute vec2 glow;
      attribute vec3 link;
      varying vec2 point, light;
      varying float strand;
      void main(){
        vec4 eye = modelViewMatrix * vec4(spark.xyz, 1.);
        // The chase camera can sweep backwards through the trail.
        light = vec2(glow.x * smoothstep(1.5, 3., -eye.z), glow.y);
        point = position.xy;
        strand = step(.000001,dot(link,link));
        if (strand > .5) {
          // Stretch a single quad along the projected segment. Reusing the sampled
          // endpoints keeps the ribbon on the surveyed path, even over slopes.
          vec3 delta = mat3(modelViewMatrix) * link;
          vec2 axis = delta.xy + eye.xy * delta.z / max(.1,-eye.z);
          axis = length(axis) > .0001 ? normalize(axis) : vec2(1.,0.);
          eye.xyz += delta * (.5 + .52 * point.x);
          eye.xy += vec2(-axis.y,axis.x) * point.y * spark.w;
        } else {
          eye.xy += point * min(spark.w, max(0., -.058 * eye.z));
        }
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec2 point, light;
      varying float strand;
      void main(){
        vec2 q = abs(point);
        float r = mix(length(q),q.y,strand);
        float halo = max(0., 1. - r);
        float core = 1. - smoothstep(.045, .21, r);
        float rays = 1. - smoothstep(.24, 1., q.x + .91*q.y + 23. * q.x * q.y);
        vec3 ice = mix(vec3(.025,.71,1.),tint,.32);
        vec3 hue = mix(ice, vec3(1.,.47,.045), light.y);
        float alpha = .52 * halo * halo + .8 * core + .88 * rays * light.y * (1.-strand);
        vec3 hot = mix(vec3(.58,1.,1.),vec3(1.,.94,.57),light.y);
        gl_FragColor = vec4(2.05 * mix(hue, hot, core * .84), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Allow a little additive light while keeping the colour in bright sun.
        gl_FragColor *= vec4(1.,1.,1.,.78) * min(1., alpha) * light.x;
      }`,
  })
  const trail = new T.Mesh(geometry, material)
  trail.name = 'Starlight'
  trail.visible = false
  scene.add(trail)

  // Only the first few metres are surveyed. Sample at pilot height so that
  // low beams, pillars and the bridge parapet end the stream before impact.
  const heights = new Float32Array(samples + 1)
  const offsetsX = new Float32Array(samples + 1), offsetsZ = new Float32Array(samples + 1)
  let revision
  const origin = new T.Vector3(),
    goal = new T.Vector3(),
    bounds = new T.Box3(),
    sample = new T.Vector3()
  let airborne,
    kind,
    reach = 0,
    dx,
    dz,
    count,
    opacity,
    clock
  function survey(p, target, air, length, detour) {
    revision = detour?.revision
    origin.copy(p)
    goal.copy(target)
    airborne = air
    kind = target.type
    const bends = detour?.points
    let leg = 0, along = 0, a = p, b = bends?.[0] ?? target
    let span = bends ? Math.hypot(b.x-a.x, b.z-a.z) : length
    dx = (b.x-a.x) / Math.max(0.001, span)
    dz = (b.z-a.z) / Math.max(0.001, span)
    let previous = p.y
    heights[0] = p.y + 0.6
    reach = 0
    bounds.makeEmpty()
    for (let i = 1; i <= samples; i++) {
      const d = i * step
      while (bends && d > along + span && leg + 1 < bends.length) {
        a = b
        b = bends[++leg]
        along += span
        span = Math.hypot(b.x-a.x, b.z-a.z)
        dx = (b.x-a.x) / Math.max(0.001, span)
        dz = (b.z-a.z) / Math.max(0.001, span)
      }
      if (d > along + span) break
      const x = a.x + dx * (d-along),
        z = a.z + dz * (d-along)
      if (bends) {
        offsetsX[i] = x-p.x
        offsetsZ[i] = z-p.z
      }
      const floor = surface(x, z)
      const y = air ? Math.max(floor, mix(p.y, target.y, d / length)) : floor
      if (Math.abs(y - previous) > 0.7 || world.blocked(x, y, z)) break
      if (z >= -60 && z <= 54 && Math.abs(x) > 3.8 && Math.abs(x) < 5 && y < surface(0, z) + 1.1)
        break
      previous = y
      heights[i] = y + 0.6 + (target.type === 'fly' ? (0.4 * d) / length : 0)
      reach = d
      if (d >= 1.35 - step) bounds.expandByPoint(sample.set(x, heights[i], z))
    }
    // The source quad sits at the origin. Cull and sort the actual path,
    // allowing for the motes' drift and the largest glint's half diagonal.
    bounds.getBoundingSphere(geometry.boundingSphere)
    geometry.boundingSphere.radius += 0.85
  }

  function put(d, side, lift, size, power, gold, previous = -1) {
    if (d <= 1.35 || d >= reach) return -1
    const u = d / step,
      i = Math.floor(u)
    const wave = 1.23 * d - clock * 1.6
    side += 0.132 * Math.sin(wave)
    const y = mix(heights[i], heights[i + 1], u - i) + 0.09 * Math.cos(wave) + lift
    const fade = ease(1.35, 2.65, d) * ease(reach, reach - 1.45, d)
    const x = origin.x + (revision ? mix(offsetsX[i], offsetsX[i+1], u-i) : dx*d) - dz*side,
      z = origin.z + (revision ? mix(offsetsZ[i], offsetsZ[i+1], u-i) : dz*d) + dx*side
    spark.setXYZW(count, x, y, z, size)
    if (previous < 0) link.setXYZ(count, 0, 0, 0)
    else
      link.setXYZ(
        count,
        spark.getX(previous) - x,
        spark.getY(previous) - y,
        spark.getZ(previous) - z,
      )
    glow.setXY(count, opacity * power * fade, gold)
    return count++
  }
  function hide() {
    trail.visible = false
    geometry.instanceCount = 0
    airborne = undefined
  }
  // Only the supplied clock drives motion, so the caller can freeze it.
  function update(p, target, time, _dt, detour) {
    if (!target) return hide()
    const distance = Math.hypot(target.x - p.x, target.y - p.y, target.z - p.z)
    const near = target.resident ? 2.75 : arrival[target.type] ?? 5
    const air = !!(p.flying || p.landing || target.type === 'fly')
    const length = air ? distance : Math.hypot(target.x - p.x, target.z - p.z)
    if (!(distance > near && length > 2)) return hide()
    tint.set(target.hue ?? 0xffd278)
    if (air !== airborne || target.type !== kind || !goal.equals(target) || !origin.equals(p) ||
        revision !== detour?.revision)
      survey(p, target, air, length, detour)
    else if (clock === time) return
    opacity = ease(near, near + 1.6, distance)
    clock = time
    count = 0
    for (let head = (time * 2.65) % spacing; head < reach + span; head += spacing) {
      const flare = 0.37 + 0.035 * Math.sin(5.6 * time + head)
      let previous = put(head, 0, 0, flare, 1, 1)
      for (let i = 1; i < tail; i++) {
        const u = i / tail
        previous = put(
          head - span * u,
          0,
          0,
          0.114 - 0.059 * u,
          1 - u * u,
          0.74 * (1 - u) ** 4,
          previous,
        )
      }
      for (let i = 0; i < flies; i++) {
        const a = i * 2.4 + head * 0.72 + time * 0.38
        put(
          head - (span * i) / flies,
          0.17 * Math.sin(a),
          0.18 * Math.cos(a),
          0.13 + 0.03 * Math.sin(a * 2.3),
          0.68 + 0.3 * Math.sin(a * 2.3),
          i % 4 ? 0.16 : 0.84,
        )
      }
    }
    geometry.instanceCount = count
    trail.visible = count > 0
    if (count) data.needsUpdate = true
  }
  return { update, hide }
}
