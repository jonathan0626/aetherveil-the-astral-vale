import * as T from 'three'
import { ease, mix, clamp } from './valley.js'

const { sin, cos, PI } = Math
const turn = PI * 2

// One depth-tested ribbon batch for the braided cord, loop, knot and flying
// strands. A width coordinate in the shader gives each strand a soft fringe.
export function snareArt(engine) {
  const { scene, camera, low } = engine
  const geometry = new T.BufferGeometry()
  const capacity = low ? 192 : 320
  const data = new T.InterleavedBuffer(new Float32Array(capacity * 6 * 6), 6).setUsage(
    T.DynamicDrawUsage,
  )
  geometry.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  geometry.setAttribute('strand', new T.InterleavedBufferAttribute(data, 3, 3))
  const tint = new T.Color()
  const cloth = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { tint: { value: tint }, pulse: { value: 0 } },
    vertexShader: `
      attribute vec3 strand;
      varying vec3 rope;
      void main(){
        rope=strand;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 rope;
      uniform vec3 tint;
      uniform float pulse;
      void main(){
        float across=abs(rope.y);
        float twist=sin(rope.x*150.+rope.y*10.-pulse*2.);
        float knot=smoothstep(.85,1.,cos(rope.x*26.-pulse*6.));
        float core=1.-smoothstep(.22,.36,across);
        float glow=pow(max(0.,1.-across),2.);
        vec3 gold=mix(vec3(.58,.24,.035),vec3(1.,.82,.42),.51+.48*twist);
        vec3 color=mix(tint,gold,.89*core);
        color+=vec3(.42,.37,.31)*(knot+1.-smoothstep(0.,.09,across));
        gl_FragColor=vec4(color,clamp((core+.65*glow)*rope.z,0.,1.));
      }
    `,
  })
  cloth.forceSinglePass = true
  const mesh = new T.Mesh(geometry, cloth)
  mesh.name = 'Starweave lasso'
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)

  const start = new T.Vector3(),
    end = new T.Vector3(),
    center = new T.Vector3(),
    knot = new T.Vector3()
  const right = new T.Vector3(),
    up = new T.Vector3(),
    front = new T.Vector3()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    axis = new T.Vector3(),
    edge = new T.Vector3()
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let n = 0,
    time = 0,
    age = 0,
    effect = '',
    radius = 1,
    recoil = 0
  function vertex(p, width, u, v, alpha) {
    const buf = data.array
    const i = n++ * 6
    buf[i] = p.x + edge.x * width
    buf[i + 1] = p.y + edge.y * width
    buf[i + 2] = p.z + edge.z * width
    buf[i + 3] = u
    buf[i + 4] = v
    buf[i + 5] = alpha
  }
  function line(width, alpha, from, to, taper = 1) {
    edge.subVectors(a, camera.position).cross(axis.subVectors(b, a)).normalize()
    vertex(a, width, from, 1, alpha)
    vertex(b, width * taper, to, 1, alpha)
    vertex(a, -width, from, -1, alpha)
    vertex(a, -width, from, -1, alpha)
    vertex(b, width * taper, to, 1, alpha)
    vertex(b, -width * taper, to, -1, alpha)
  }
  function grip() {
    if (engine.chasing && engine.riderTip) engine.riderTip.getWorldPosition(start)
    else {
      const tip = engine.wandTip
      if (Number.isFinite(tip?.x) && Number.isFinite(tip?.y))
        start.set(tip.x, tip.y, 0.5).applyMatrix4(camera.projectionMatrixInverse)
      else start.set(0.28, -0.26, -1)
      start
        .multiplyScalar(-0.84 / start.z)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
    }
  }
  function loop(r, w, tilt, angle, power, count) {
    for (let i = 0; i <= count; i++) {
      const q = i / count
      const t = turn * q + angle
      const x = r * cos(t),
        y = r * sin(t)
      b.copy(center)
        .addScaledVector(right, x)
        .addScaledVector(up, y * cos(tilt))
        .addScaledVector(front, y * sin(tilt))
      if (i) line(w, power, (i - 1) / count, q)
      a.copy(b)
    }
  }
  function cord(from, to, width, sag, alpha) {
    const count = low ? 20 : 36
    a.copy(from)
    for (let i = 1; i <= count; i++) {
      const q = i / count
      b.lerpVectors(from, to, q)
      const depth = 4 * q * (1 - q)
      b.y -= depth * sag
      b.addScaledVector(right, depth * sag * 0.24 * sin(q * 9 - time * 6))
      line(width * (0.36 + q * 0.64), alpha, (i - 1) / count, q)
      a.copy(b)
    }
  }
  function glints(r, tilt, width) {
    const count = low ? 6 : 11
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + time * 1.8
      const flare = (0.5 + 0.5 * sin(i * 5.3 - time * 7)) ** 2
      const d = r * (1.12 + 0.19 * flare)
      a.copy(center)
        .addScaledVector(right, d * cos(angle))
        .addScaledVector(up, d * sin(angle) * cos(tilt))
        .addScaledVector(front, d * sin(angle) * sin(tilt))
      const size = width * (0.6 + flare)
      b.copy(a).addScaledVector(up, size)
      line(size * 0.45, flare, 0, 0.04, 0)
      b.copy(a).addScaledVector(up, -size)
      line(size * 0.45, flare, 0, 0.04, 0)
      b.copy(a).addScaledVector(right, size * 0.66)
      line(size * 0.45, flare, 0, 0.04, 0)
      b.copy(a).addScaledVector(right, -size * 0.66)
      line(size * 0.45, flare, 0, 0.04, 0)
    }
  }
  function spray(t, scale, power) {
    const count = low ? 12 : 20
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4
      const f = (0.45 + 0.55 * sin(i * 17.3) ** 2) * scale
      const away = cos(8.5 * i) * 0.48
      const length = f * (1 - (1 - t) ** 3)
      a.copy(end)
        .addScaledVector(right, cos(angle) * length)
        .addScaledVector(up, sin(angle) * length - 0.42 * t * t)
        .addScaledVector(front, away * length)
      b.copy(a)
        .addScaledVector(up, f * 0.17 * (1 - t))
        .addScaledVector(right, cos(angle) * 0.08)
      line(f * 0.058, (1 - t) * power, 0, 0.2, 0)
    }
  }
  function hide() {
    mesh.visible = false
    effect = ''
  }
  function throwTo(point, den) {
    effect = 'rope'
    tint.set(den?.hue ?? 0x77dbff)
    end.copy(point)
    age = 0
  }
  function retract() {
    effect = 'return'
    recoil = radius
    age = 0
  }
  function burst(point, den) {
    effect = 'seal'
    end.copy(point)
    tint.set(den.hue)
    age = 0
  }
  function strike(point, den, dead) {
    effect = dead ? 'dissolve' : 'hit'
    tint.set(dead ? den.hue : 0xff9d80)
    end.copy(point)
    age = 0
  }
  function draw(hunt, dt, point) {
    if (!effect && !hunt.equipped) return
    age += dt
    if (!reduced?.matches) time += dt
    n = 0
    grip()
    right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    front.set(0, 0, 1).applyQuaternion(camera.quaternion)
    cloth.uniforms.pulse.value = time
    const segments = low ? 44 : 72
    if (effect === 'rope' || effect === 'return') {
      if (point) end.copy(point)
      const pulling = effect === 'return'
      const reeling = hunt.phase === 'reel'
      const tension = reeling ? hunt.progress : 0
      const free = pulling ? 1 - ease(0, 0.35, age) : reeling ? 1 : ease(0, 1, hunt.progress)
      const reach = Math.min(1, end.distanceTo(camera.position) / 6)
      center.lerpVectors(start, end, free)
      center.y += free * (1 - free) * reach * 2.1
      const sweet = reeling && tension >= hunt.zoneStart && tension <= hunt.zoneEnd
      const pulse = reduced?.matches ? 0 : sin(time * 5)
      const tilt = -0.81 + 0.12 * pulse
      const width = (0.04 + reach * 0.067) * (sweet ? 1.4 : 1)
      const size = pulling ? recoil : (1.15 - 0.33 * tension) * (0.78 + 0.22 * reach)
      radius = mix(0.055, size, free)
      knot
        .copy(center)
        .addScaledVector(up, -radius * cos(tilt))
        .addScaledVector(front, -radius * sin(tilt))
      loop(radius, width, tilt, -PI / 2, 1, segments)
      loop(radius * 1.075, width * 0.38, tilt + 0.13, -PI / 2, 0.88, segments)
      if (sweet && !pulling) glints(radius, tilt, width)
      cord(start, knot, width * 0.84, (reeling ? 0.13 : 0.62) * free, 0.98)
      center.copy(knot)
      loop(width * 0.96, width * 0.68, 0.18, time, 1, 12)
      if (pulling && free <= 0) hide()
    } else if (effect) {
      const captured = effect === 'seal',
        impact = effect === 'hit'
      const t = clamp(age / (impact ? 0.3 : 0.77), 0, 1)
      if (!captured && age < 0.22) cord(start, end, 0.075, 0, 1 - age / 0.22)
      if (captured) {
        center.copy(end)
        loop(0.12 + radius * (1 - ease(0, 0.42, t)), 0.14, -0.4, t, 1 - t, segments)
        loop(t * 1.65, 0.09, -0.7, t, 1 - t, segments)
      }
      spray(t, impact ? 0.7 : 1.84, captured ? 2 : 1.3)
      if (t >= 1) hide()
    } else if (hunt.equipped) {
      // A small pair of loops at the wand tells the player which tool is active.
      tint.set(hunt.locked ? 0x61ffdf : 0xffc76a)
      center.copy(start)
      const scale = engine.chasing ? 3 : 1
      loop(scale * 0.071, scale * 0.006, 0.81, time, 0.98, 32)
      loop(scale * 0.061, scale * 0.005, 0.68, -time, 0.87, 32)
    }
    mesh.visible = !!n && (!!effect || hunt.equipped)
    geometry.setDrawRange(0, n)
    data.needsUpdate = true
  }
  return { hide, throwTo, retract, burst, strike, draw }
}
