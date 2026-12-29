import * as T from 'three'
import { createDrake } from './drake.js'
import { createFox } from './violet-fox.js'
import { createOwl } from './frost-owl.js'
import { createRay } from './dawn-ray.js'
import { awake, tintOf, activeId, formOf } from './bond.js'
import { surface } from './valley.js'
import { travelScale } from './companion-size.js'

import { createHare } from './lunar-hare.js'
import { createPhoenix } from './ember-phoenix.js'
import { createHart } from './verdant-hart.js'
import { createSilkmoth } from './silk-moth.js'
export const makers = {
  hare: createHare,
  ember: createPhoenix,
  hart: createHart,
  silkmoth: createSilkmoth,
  lumen: createDrake,
  fox: createFox,
  owl: createOwl,
  ray: createRay,
}

export function release(model) {
  const skeletons = new Set()
  model.root.traverse((o) => {
    if (!o.isSkinnedMesh) return
    skeletons.add(o.skeleton)
    o.geometry.dispose()
    o.material.dispose()
  })
  for (const rig of skeletons) rig.dispose()
}
// Only one creature is attached to either scene. Keep the most recent
// alternate for quick previews without retaining all skinned rigs.
export function familiar(engine, settings) {
  let drake,
    burst = 0,
    heading = 0,
    drifting = 0
  const goal = new T.Vector3()
  const rest = new T.Vector3()
  let spare
  function ensure(id = activeId(settings), form = formOf(settings, id)) {
    if (drake?.id === id && drake.form === form) return drake
    if (drake) {
      drake.root.visible = false
      drake.root.removeFromParent()
    }
    const old = drake
    if (spare?.id === id && spare.form === form) drake = spare
    else {
      if (spare) release(spare)
      drake = { ...makers[id](engine.low, form >= 2, form === 3), id, form }
    }
    spare = old
    drake.root.visible = false
    engine.scene.add(drake.root)
    return drake
  }
  function update(p, dt, time, preview, third, aim, frontView = p.front) {
    if (preview || !awake(settings)) {
      if (drake) drake.root.visible = false
      return
    }
    const { root, update, id, form } = ensure()
    if (root.parent !== engine.scene) engine.scene.add(root)
    const speed = Math.hypot(p.vx, p.vz, p.vy)
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    const narrow = engine.camera.aspect < 0.85
    // In first person the companion scouts ahead on the left. Keep the
    // reticle clear while aiming, including on narrow touch viewports.
    const full = form === 3
    const size = travelScale(id, form, third, narrow)
    let forward = third ? 0.22 : aim ? 0.28 : narrow ? 3.25 : 2.62
    let side = third ? 1.12 : narrow ? 0.7 : 1.47
    let above = third ? 1.76 : 1.91
    if (full) {
      // Fold back alongside the player when aiming. In front view the
      // larger companion stands behind the shoulder, away from the lens.
      if (third && frontView) {
        forward = narrow ? -2.55 : -1.05
        side = narrow ? 1.74 : 1.57
        above = narrow ? 1.68 : 2.05
      } else if (third) {
        forward = narrow ? 1.48 : 0.34
        side = narrow ? 1.14 : 1.57
        above = narrow ? 2.38 : 1.96
      } else {
        forward = aim ? -0.35 : narrow ? 3.92 : 2.98
        side = aim ? 1.72 : narrow ? 0.84 : 1.52
        above = 2.19
      }
    }
    goal.set(
      p.x + c * -side + s * forward,
      p.y + above + 0.105 * Math.sin(time * 2.42) + 0.17 * burst,
      p.z + s * -side - c * forward,
    )
    goal.y = Math.max(goal.y, surface(goal.x, goal.z) + (full ? 0.92 * size : 0.59))
    if (engine.world.blocked(goal.x, goal.y - 0.23, goal.z)) {
      const offset = full ? 0.94 : 0.45
      goal.set(p.x - c * offset, p.y + (full ? 2.64 : 2.16), p.z - s * offset)
    }
    const dist = root.position.distanceToSquared(goal)
    const reset = !root.visible || dist > 8 ** 2 || dt === 0
    rest.copy(root.position)
    if (reset) root.position.copy(goal)
    else root.position.lerp(goal, 1 - Math.exp(-dt * (speed > 12 ? 12 : 7.5)))
    // A sharp yaw change can swing the trailing model through the sight.
    // Keep the near wing outside the firing line, including the first frame.
    if (full && aim) {
      const lateral = (p.x - root.position.x) * c + (p.z - root.position.z) * s
      const shift = Math.max(0, 1.08 * size - lateral)
      root.position.x -= shift * c
      root.position.z -= shift * s
    }
    const want = (third || speed > 0.7 || burst > 0.1 ? Math.PI : -0.33) - p.yaw
    const delta = Math.atan2(Math.sin(want - heading), Math.cos(want - heading))
    heading += reset ? delta : delta * (1 - Math.exp(-5.6 * dt))
    const bank = reset
      ? 0
      : T.MathUtils.clamp((root.position.x - rest.x) * c + (root.position.z - rest.z) * s, -1, 1)
    drifting += (bank - drifting) * (1 - Math.exp(-6 * dt))
    root.rotation.set(0, heading, 0)
    root.scale.setScalar(size)
    root.visible = true
    burst = Math.max(0, burst - 2.4 * dt)
    update(time, dt, { speed, bank: drifting, burst, tint: tintOf(settings) })
  }
  return {
    ensure,
    update,
    pulse() {
      burst = 1
      return ensure().root.position
    },
    reset() {
      if (drake) {
        drake.root.visible = false
        drake.root.removeFromParent()
      }
      drifting = 0
      burst = 0
    },
  }
}
