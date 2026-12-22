import * as T from 'three'
import { ease, mix, surface } from './valley.js'

const step = 0.4,
  samples = 30,
  spacing = 2.8,
  span = 1.7
const arrival = { den: 4.8, tune: 4.8, mote: 3, chime: 2.85, fly: 3.6, nova: 5.5, bloom: 5.5 }

// Each little comet has a golden four-point head, a trail in its spirit's
// colour and a few fireflies drifting free. All share one depth-tested draw.
export function starlight({ scene, world, low }) {
  const tail = low ? 7 : 12,
    flies = low ? 3 : 6
  const capacity = Math.ceil((samples * step + span) / spacing) * (tail + flies)
  const data = new T.InstancedInterleavedBuffer(new Float32Array(capacity * 6), 6)
  data.setUsage(T.DynamicDrawUsage)
  const spark = new T.InterleavedBufferAttribute(data, 4, 0)
  const glow = new T.InterleavedBufferAttribute(data, 2, 4)
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  geometry.setAttribute('spark', spark)
  geometry.setAttribute('glow', glow)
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
      varying vec2 point, light;
      void main(){
        vec4 eye = modelViewMatrix * vec4(spark.xyz, 1.);
        // The chase camera can sweep backwards through the trail.
        light = vec2(glow.x * smoothstep(1.5, 3., -eye.z), glow.y);
        point = position.xy;
        eye.xy += point * min(spark.w, max(0., -.044 * eye.z));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec2 point, light;
      void main(){
        vec2 q = abs(point);
        float r = length(q);
        float halo = max(0., 1. - r);
        float core = 1. - smoothstep(.05, .2, r);
        float rays = 1. - smoothstep(.28, 1., q.x + q.y + 19. * q.x * q.y);
        vec3 hue = mix(tint*tint, vec3(1., .42, .04), .93 * light.y);
        float alpha = .46 * halo * halo + .78 * core + .76 * rays * light.y;
        gl_FragColor = vec4(1.65 * mix(hue, vec3(1., .89, .54), core * .82 * light.y), 1.);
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
  function survey(p, target, air, length) {
    origin.copy(p)
    goal.copy(target)
    airborne = air
    kind = target.type
    dx = (target.x - p.x) / length
    dz = (target.z - p.z) / length
    let previous = p.y
    heights[0] = p.y + 0.6
    reach = 0
    bounds.makeEmpty()
    for (let i = 1; i <= samples; i++) {
      const d = i * step
      if (d > length) break
      const x = p.x + dx * d,
        z = p.z + dz * d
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

  function put(d, side, lift, size, power, gold) {
    if (d <= 1.35 || d >= reach) return
    const u = d / step,
      i = Math.floor(u)
    const wave = 1.23 * d - clock * 1.6
    side += 0.132 * Math.sin(wave)
    const y = mix(heights[i], heights[i + 1], u - i) + 0.09 * Math.cos(wave) + lift
    const fade = ease(1.35, 2.65, d) * ease(reach, reach - 1.45, d)
    spark.setXYZW(count, origin.x + dx * d - dz * side, y, origin.z + dz * d + dx * side, size)
    glow.setXY(count++, opacity * power * fade, gold)
  }
  function hide() {
    trail.visible = false
    geometry.instanceCount = 0
    airborne = undefined
  }
  // Only the supplied clock drives motion, so the caller can freeze it.
  function update(p, target, time, _dt) {
    if (!target) return hide()
    const distance = Math.hypot(target.x - p.x, target.y - p.y, target.z - p.z)
    const near = arrival[target.type] ?? 5
    const air = !!(p.flying || p.landing || target.type === 'fly')
    const length = air ? distance : Math.hypot(target.x - p.x, target.z - p.z)
    if (!(distance > near && length > 2)) return hide()
    tint.set(target.hue ?? 0xffd278)
    if (air !== airborne || target.type !== kind || !goal.equals(target) || !origin.equals(p))
      survey(p, target, air, length)
    else if (clock === time) return
    opacity = ease(near, near + 1.6, distance)
    clock = time
    count = 0
    for (let head = (time * 2.25) % spacing; head < reach + span; head += spacing) {
      for (let i = 1; i < tail; i++) {
        const u = i / tail
        put(head - span * u * (0.5 + 0.5 * u), 0, 0, 0.19 - 0.115 * u, 0.87 * (1 - u), 0)
      }
      for (let i = 0; i < flies; i++) {
        const a = i * 2.4 + head * 0.72 + time * 0.38
        put(
          head - (span * i) / flies,
          0.13 * Math.sin(a),
          0.18 * Math.cos(a),
          0.105,
          0.62 + 0.3 * Math.sin(a * 2.3),
          i % 4 ? 0.16 : 0.84,
        )
      }
      put(head, 0, 0, 0.31, 1, 1)
    }
    geometry.instanceCount = count
    trail.visible = count > 0
    if (count) data.needsUpdate = true
  }
  return { update, hide }
}
