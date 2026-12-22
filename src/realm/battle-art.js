import * as T from 'three'
import { castArt } from './cast-art.js'
import { wardens } from './battle-wardens.js'
import { orbCapacity } from './attacks.js'
import { gates } from './valley.js'

const tau = 2 * Math.PI
const { sin, cos } = Math
const life = { cleave: 0.31, bolt: 0.36, frost: 0.86, arc: 0.47, guard: 0.63, burst: 1.1 }
const flame = new T.Color(0xff310e),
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
  const m = new T.MeshBasicMaterial()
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
        // Every orb has a red danger edge. The rotating seams inside it take
        // their colour from the gate, not a per-species shader or texture.
        float seam=pow(max(0.,cos(11.*shell.x+8.*shell.y+3.*shell.z)),12.);
        outgoingLight=vec3(.073,.003,.015)+diffuseColor.rgb*(.052+seam*.87);
        outgoingLight+=vec3(4.,.054,.01)*(rim*rim+.063+.92*exp(-21.*rim));
        #include <opaque_fragment>`,
      )
  }
  const mesh = new T.InstancedMesh(geo, m, orbCapacity)
  mesh.name = 'Crimson fire'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0, flame)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  root.add(mesh)
  return mesh
}

export function battleArt(engine) {
  const { scene, tex, low, camera } = engine
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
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
  const needle = new T.Vector3(0.5, 0.5, 1.95)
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
  const origin = new T.Vector3()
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
  function emit({ type, from, to, hue, hit, primary, shatter, reflected, wand, eclipse, radius }) {
    if (!Object.hasOwn(life, type)) return
    const event = events[cursor++ % events.length]
    event.age = 0
    event.fresh = true
    event.shatter = shatter
    event.reflected = reflected
    // Capture ownership at cast time. Swapping wands in the backpack must
    // leave a live chain unchanged, and companion spells keep their own FX.
    event.wand = wand
    event.eclipse = eclipse
    event.attack = type === 'cleave' ? from.kind?.attack : null
    event.radius = radius ?? from.kind?.radius
    event.yaw = from.yaw ?? Math.atan2(to.x - from.x, to.z - from.z)
    event.type = type
    event.primary = primary
    event.hit = hit
    event.extent = to.ground ? 1.35 : to.boss ? 1.45 : 0.93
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
  const fx = castArt({ line, glow, low, eye, camera, motion })
  function missiles(battle, dt) {
    orbs.count = 0
    for (let i = 0; i < battle.orbs.length; i++) {
      const o = battle.orbs[i],
        trail = trails[i]
      if (!o.alive) {
        trail.active = false
        continue
      }
      tailTint.setHex(o.hue ?? 0xff310e)
      orbs.setColorAt(orbs.count, tailTint)
      start.copy(o)
      if (o.source?.kind?.attack === 'sting') {
        end.set(o.x + o.vx, o.y + o.vy, o.z + o.vz)
        pose.lookAt(start, end, up).scale(needle)
      } else pose.makeRotationZ(motion ? time * 4.8 + i : 0)
      orbs.setMatrixAt(orbs.count++, pose.setPosition(start))
      if (trail.active && dt > 0 && trail.last.distanceToSquared(start) < 16)
        trail.velocity.subVectors(trail.last, start).normalize()
      else if (Number.isFinite(o.vx)) trail.velocity.set(-o.vx, -o.vy, -o.vz).normalize()
      else trail.velocity.subVectors(start, eye).normalize()
      trail.last.copy(start)
      trail.active = true
      glow(start, flame, 3.6, 1.98)
      basis(trail.velocity)
      const n = motion ? (low ? 8 : 12) : 0
      for (let j = 0; j < n; j++) {
        const f = j / n,
          a = f * 9 + time * 13,
          r = 0.33 * (1 - f * 0.84)
        end
          .copy(start)
          .addScaledVector(along, 2 * f)
          .addScaledVector(u, r * cos(a))
          .addScaledVector(v, r * sin(a))
        if (j) line(branch, end, tailTint, 1 - f, 0.034)
        branch.copy(end)
        glow(end, tailTint, (1 - f) * 3, 0.73 * (1 - f))
      }
      end.copy(start).addScaledVector(along, 2.1)
      line(start, end, flame, 0.93, 0.185, 0)
    }
    orbs.visible = orbs.count > 0
    if (orbs.visible) orbs.instanceMatrix.needsUpdate = orbs.instanceColor.needsUpdate = true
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
    if (battle.ward > 0) fx.shield(time, p, chase, battle.ward, battle.parry, battle.wardWand)
    else if (battle.sunshield > 0) fx.shield(time, p, chase, battle.sunshield, false, 'solar')
    if (battle.brandTime > 0 && battle.brand?.alive) fx.brand(battle.brand, battle.brandTime)
    if (battle.wildlife) {
      for (const e of battle.wildlife) if (e.alive && (e.charge > 0 || e.lunge > 0)) fx.warning(e)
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
      glow(start, color, e.frozen > 0 ? 0.27 : 0.73 + e.charge * 2 + e.hit, 2.36 * s)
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
        // Four fangs close around the source of the next volley. Distance
        // to the center tracks the same windup as the gameplay timer.
        if (!e.frozen) {
          const r = s * (1.35 - 0.97 * e.charge)
          for (let j = 0; j < 4; j++) {
            const a = (j * tau) / 4 + (motion ? e.charge : 0)
            end
              .copy(start)
              .addScaledVector(u, r * cos(a))
              .addScaledVector(v, r * sin(a))
            branch.copy(end).lerp(start, 0.8)
            line(end, branch, flame, 1.63 * e.charge, s * 0.094, 0)
          }
        }
        for (let j = 0; j < 14; j++) {
          const a = (j * tau) / 14 + (motion ? time : 0)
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
      if (e.age === Infinity) continue
      // Preserve the initial flash when a cast follows a slow frame.
      e.age += e.fresh ? Math.min(0.036, dt) : dt
      e.fresh = false
      const t = e.age / life[e.type]
      if (t >= 1) {
        e.age = Infinity
        continue
      }
      if (e.type === 'cleave') {
        fx.cleave(e, t)
        continue
      }
      const ray = e.type !== 'burst' && e.type !== 'guard'
      if (ray) {
        muzzle(e, chase)
        fx.streak(e, t, origin)
      }
      if (!ray) fx.impact(e, t)
      else if (e.hit && t > 0.052) fx.impact(e, (t - 0.052) / 0.948)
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
