import * as T from 'three'
import { wardens } from './battle-wardens.js'
import { orbCapacity } from './attacks.js'
import { gates, ease } from './valley.js'

const tau = 2 * Math.PI
const { sin, cos, PI } = Math
const life = { bolt: 0.35, frost: 0.86, arc: 0.47, guard: 0.63, burst: 1.1 }
const white = new T.Color(0xfff7df),
  flame = new T.Color(0xff310e),
  ice = new T.Color(0x61edff)
const accents = new Map(gates.map((g) => [g.id, new T.Color(g.hue)]))
const tailTint = new T.Color()

// Compact dynamic buffers for all rays, impact shards and soft particles.
// Each burst can have its own hue and lifetime without a separate material.
function stream(root, count, texture) {
  const g = new T.BufferGeometry()
  function attr(name, n) {
    const a = new T.BufferAttribute(new Float32Array(n * count), n)
    g.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const pos = attr('position', 3),
    color = attr('color', 3)
  const size = texture ? attr('diameter', 1) : null
  const style = {
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
  }
  const mesh = texture
    ? new T.Points(g, new T.PointsMaterial({ ...style, map: texture, size: 1 }))
    : new T.Mesh(g, new T.MeshBasicMaterial({ ...style, side: T.DoubleSide }))
  mesh.material.forceSinglePass = true
  if (texture)
    mesh.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float diameter;\n' +
        shader.vertexShader.replace(
          '#include <logdepthbuf_vertex>',
          'gl_PointSize = min(210.,gl_PointSize * diameter);\n#include <logdepthbuf_vertex>',
        )
    }
  mesh.name = texture ? 'Spell embers' : 'Spell filaments'
  mesh.frustumCulled = false
  mesh.visible = false
  root.add(mesh)
  let n = 0
  return {
    begin() {
      n = 0
    },
    put(v, c, power, w = 0) {
      if (n >= count) return
      pos.setXYZ(n, v.x, v.y, v.z)
      color.setXYZ(n, c.r * power, c.g * power, c.b * power)
      if (size) size.setX(n, w)
      n++
    },
    finish() {
      mesh.visible = n > 0
      if (!n) return
      g.setDrawRange(0, n)
      for (const a of Object.values(g.attributes)) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, n * a.itemSize)
        a.needsUpdate = true
      }
    },
  }
}

// Red-black seeds have a solid core in daylight and a narrow incandescent rim.
function shots(root) {
  const geo = new T.IcosahedronGeometry(0.326, 1)
  const m = new T.MeshBasicMaterial({ color: 0x4a071d })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 shell;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nshell=normalize(mat3(modelViewMatrix)*position);',
      )
    shader.fragmentShader =
      'varying vec3 shell;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float rim = 1.-abs(normalize(shell).z);
        outgoingLight+=vec3(4.,.054,.01)*(rim*rim+.094+.92*exp(-21.*rim));
        #include <opaque_fragment>`,
      )
  }
  const mesh = new T.InstancedMesh(geo, m, orbCapacity)
  mesh.name = 'Crimson fire'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  root.add(mesh)
  return mesh
}

export function battleArt(engine) {
  const { scene, tex, low, camera } = engine
  const root = new T.Group()
  root.name = 'Dark crystal sentinels'
  root.visible = false
  scene.add(root)
  const sentinels = wardens(root, low, false),
    regent = wardens(root, low, true)
  const orbs = shots(root)
  const sparks = stream(root, low ? 1300 : 2400, tex)
  const rays = stream(root, low ? 9000 : 17280)
  const glow = sparks.put,
    vertex = rays.put
  const pose = new T.Matrix4()
  const eye = new T.Vector3(),
    axis = new T.Vector3(),
    side = new T.Vector3(),
    edge = new T.Vector3()
  const start = new T.Vector3(),
    end = new T.Vector3(),
    branch = new T.Vector3(),
    tangent = new T.Vector3()
  const along = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3()
  const point = new T.Vector3(),
    origin = new T.Vector3()
  const up = new T.Vector3(0, 1, 0),
    east = new T.Vector3(1, 0, 0)
  const trails = Array.from({ length: orbCapacity }, () => ({
    last: new T.Vector3(),
    velocity: new T.Vector3(),
    active: false,
  }))
  const events = Array.from({ length: 16 }, () => ({
    from: new T.Vector3(),
    to: new T.Vector3(),
    color: new T.Color(),
    age: Infinity,
    type: 'bolt',
  }))
  let cursor = 0,
    time = 0
  function emit({ type, from, to, hue, hit, primary = false }) {
    if (!Object.hasOwn(life, type)) return
    const event = events[cursor++ % events.length]
    event.age = 0
    event.type = type
    event.primary = primary
    event.hit = hit
    event.extent = to.boss ? 1.45 : 0.93
    event.color.set(hue)
    event.from.copy(from)
    event.to.copy(to)
  }

  function line(a, b, color, power, width, tip = width) {
    side.subVectors(a, eye).cross(axis.subVectors(b, a)).normalize()
    vertex(edge.copy(a).addScaledVector(side, width), color, power)
    vertex(edge.copy(b).addScaledVector(side, tip), color, power)
    vertex(edge.copy(a).addScaledVector(side, -width), color, power)
    if (tip === 0) return
    vertex(edge.copy(a).addScaledVector(side, -width), color, power)
    vertex(edge.copy(b).addScaledVector(side, tip), color, power)
    vertex(edge.copy(b).addScaledVector(side, -tip), color, power)
  }
  function basis(direction) {
    along.copy(direction).normalize()
    u.crossVectors(along, Math.abs(along.y) < 0.9 ? up : east).normalize()
    v.crossVectors(u, along)
  }
  // Only the primary ray follows the wand. A subsequent chain segment
  // starts where the previous target was when the cast landed.
  function muzzle(e, chase) {
    origin.copy(e.from)
    if (!e.primary) return
    if (chase) {
      engine.riderTip?.getWorldPosition(origin)
      return
    }
    const tip = engine.wandTip
    if (!Number.isFinite(tip?.x) || !Number.isFinite(tip?.y)) return
    // The wand is an orthographic overlay. Unproject the reported tip onto
    // a plane in front of the perspective camera, matching FOV and roll.
    origin.set(tip.x, tip.y, 0.5).applyMatrix4(camera.projectionMatrixInverse)
    origin
      .multiplyScalar(-0.84 / origin.z)
      .applyQuaternion(camera.quaternion)
      .add(eye)
  }
  function streak(e, t, chase) {
    const arc = e.type === 'arc',
      cold = e.type === 'frost'
    const power = 1 - ease(0.04, arc ? 0.94 : cold ? 0.6 : 0.73, t)
    if (power <= 0) return
    muzzle(e, chase)
    basis(tangent.subVectors(e.to, origin))
    const n = low ? 16 : 28,
      length = origin.distanceTo(e.to)
    const spread = Math.min(0.5, length * 0.034)
    start.copy(origin)
    for (let i = 1; i <= n; i++) {
      const f = i / n
      const a = f * tau * 3 - time * 14
      const width = spread * sin(f * PI)
      end.lerpVectors(origin, e.to, f)
      if (arc) {
        const phase = Math.floor(t * 6) * 5.71
        end
          .addScaledVector(u, width * sin(i * 13.42 + phase))
          .addScaledVector(v, width * cos(i * 37.49 + phase))
        if (i % 4 === 0) {
          branch
            .copy(end)
            .addScaledVector(v, sin(i) * width * 2.7)
            .addScaledVector(along, 0.66)
          line(end, branch, e.color, power, 0.034, 0)
        }
      }
      const r = (cold ? 0.034 : arc ? 0.026 : 0.02) * (0.33 + f) * power
      line(start, end, e.color, 0.22 * power, r * 2.5)
      line(start, end, e.color, 3.1 * power, r)
      line(start, end, white, 2.8 * power, 0.39 * r)
      if (!arc) {
        branch
          .copy(end)
          .addScaledVector(u, width * 0.41 * cos(a))
          .addScaledVector(v, width * 0.41 * sin(a))
        if (i > 1) line(tangent, branch, e.color, power, 0.012 * power)
        tangent.copy(branch)
        glow(branch, e.color, power * 1.2, 0.26 + 0.21 * f)
      }
      glow(end, e.color, power * 0.94, 0.47)
      start.copy(end)
    }
  }

  function impact(e, t) {
    const burst = e.type === 'burst',
      guard = e.type === 'guard',
      cold = e.type === 'frost'
    const r = burst ? 3.6 : guard ? 1.15 : cold ? 1.82 : 0.74
    const fade = (1 - t) ** 2
    const n = (low ? 12 : 24) * (burst ? 2 : 1)
    const pos = point.copy(e.to)
    if (!burst && !guard) pos.addScaledVector(tangent.subVectors(eye, pos).normalize(), e.extent)
    if (guard && pos.distanceToSquared(eye) < 0.7) return
    glow(pos, e.color, (burst ? 2.7 : 1.85) * fade, 1.78 * r)
    if (burst || guard) {
      basis(tangent.subVectors(pos, eye))
      const radius = r * (1 - fade)
      for (let i = 0; i <= 48; i++) {
        const a = (tau * i) / 48
        end
          .copy(pos)
          .addScaledVector(u, radius * sin(a))
          .addScaledVector(v, radius * cos(a))
        if (i > 0 && i % 9 !== 0) line(start, end, e.color, 2 * fade, 0.056 * fade)
        glow(end, e.color, fade, 0.48)
        start.copy(end)
      }
    }
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996
      const y = 1 - ((i + 0.5) * 2) / n
      const h = Math.sqrt(1 - y * y)
      tangent.set(sin(a) * h, y, cos(a) * h)
      const d = r * (1 - fade) * (0.82 + 0.28 * sin(i * 171))
      start.copy(pos).addScaledVector(tangent, d)
      start.y -= t * t * r * 0.67
      end.copy(start).addScaledVector(tangent, r * (cold ? 0.49 : 0.21) * fade)
      glow(start, e.color, 3 * fade, 0.16 + 0.21 * fade)
      line(start, end, i % 3 ? e.color : white, 2.2 * fade, r * (cold ? 0.059 : 0.023) * fade, 0)
    }
  }

  function missiles(battle, dt) {
    orbs.count = 0
    for (let i = 0; i < battle.orbs.length; i++) {
      const o = battle.orbs[i],
        trail = trails[i]
      if (!o.alive) {
        trail.active = false
        continue
      }
      orbs.setMatrixAt(orbs.count++, pose.makeTranslation(o.x, o.y, o.z))
      start.copy(o)
      if (trail.active && dt > 0 && trail.last.distanceToSquared(start) < 16)
        trail.velocity.subVectors(trail.last, start).normalize()
      else if (Number.isFinite(o.vx)) trail.velocity.set(-o.vx, -o.vy, -o.vz).normalize()
      else trail.velocity.subVectors(start, eye).normalize()
      trail.last.copy(start)
      trail.active = true
      tailTint.setHex(o.hue ?? 0xff310e)
      glow(start, flame, 3.6, 1.98)
      basis(trail.velocity)
      for (let j = 0; j < 12; j++) {
        const f = j / 12,
          a = f * 9 + time * 13
        end
          .copy(start)
          .addScaledVector(along, 2 * f)
          .addScaledVector(u, 0.31 * cos(a))
          .addScaledVector(v, 0.31 * sin(a))
        glow(end, tailTint, (1 - f) * 3, 0.73 * (1 - f))
      }
      end.copy(start).addScaledVector(along, 2.1)
      line(start, end, flame, 0.93, 0.185, 0)
    }
    orbs.visible = orbs.count > 0
    if (orbs.visible) orbs.instanceMatrix.needsUpdate = true
  }

  function update(dt, battle, p) {
    time += dt
    const chase = engine.chasing ?? (p.third && !battle.aim)
    eye.copy(camera.position)
    sentinels(time, battle, p)
    regent(time, battle, p)
    sparks.begin()
    rays.begin()
    missiles(battle, dt)
    if (chase && battle.ward > 0) {
      const power = ease(0, 0.24, battle.ward)
      for (let j = 0; j <= 52; j++) {
        const a = (j * tau) / 52 + time
        end.set(p.x + sin(a) * 1.48, p.y + 1.1 + 0.29 * sin(2 * a - time), p.z + cos(a) * 1.48)
        if (j && j % 13 !== 0) line(start, end, ice, 0.84 * power, 0.024)
        glow(end, ice, power, 0.26)
        start.copy(end)
      }
    }
    for (const e of battle.enemies) {
      if (!e.alive) continue
      const s = e.boss ? 1.59 : 1
      start.copy(e)
      const d = eye.distanceTo(start)
      if (d > (low ? 65 : 95)) continue
      tangent.subVectors(eye, start).normalize()
      start.addScaledVector(tangent, Math.min(d * 0.74, 0.95 * s))
      const color = e.frozen > 0 ? ice : e.charge > 0.14 ? flame : accents.get(e.gate.id)
      glow(start, color, 0.73 + e.charge * 2 + e.hit, 2.36 * s)
      if (e.enraged && e.frozen <= 0) {
        const r = 1.9 * s
        for (let j = 0; j < 9; j++) {
          const a = (j * tau) / 9 + time * 1.9
          end.set(e.x + r * sin(a), e.y + 0.42 * sin(3 * a - time), e.z + r * cos(a))
          glow(end, flame, 1.85, 0.54)
        }
      }
      if (e.charge > 0 || e.frozen > 0) {
        basis(tangent)
        for (let j = 0; j < 14; j++) {
          const a = (j * tau) / 14 + time
          const r = s * (e.frozen > 0 ? 1.09 : 1.32 - e.charge)
          end
            .copy(start)
            .addScaledVector(u, r * sin(a))
            .addScaledVector(v, r * cos(a))
          glow(end, color, 1.34, 0.32)
          if (e.frozen > 0) {
            branch.copy(end).addScaledVector(v, 0.47 * s)
            line(end, branch, ice, 1.6, 0.062 * s, 0)
          }
        }
      }
    }
    for (const e of events) {
      e.age += dt
      const t = e.age / life[e.type]
      if (t >= 1) continue
      if (e.type !== 'burst' && e.type !== 'guard') streak(e, t, chase)
      if (e.hit || e.type === 'guard' || e.type === 'burst') impact(e, t)
    }
    rays.finish()
    sparks.finish()
    root.visible = root.children.some((child) => child.visible)
  }
  function clear() {
    root.visible = false
    for (const trail of trails) trail.active = false
    for (const e of events) e.age = Infinity
  }
  return { update, emit, clear }
}
