import * as T from 'three'
import { createDrake } from './drake.js'
import { createFox } from './violet-fox.js'
import { createOwl } from './frost-owl.js'
import { createRay } from './dawn-ray.js'
import { awake, tintOf, activeId, formOf } from './bond.js'
import { surface } from './valley.js'

import { createHare } from './lunar-hare.js'
import { createPhoenix } from './ember-phoenix.js'
import { createHart } from './verdant-hart.js'
export const makers = {
  hare: createHare,
  ember: createPhoenix,
  hart: createHart,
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
  function update(p, dt, time, preview, third, aim) {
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
    const forward = third ? 0.22 : aim ? 0.28 : narrow ? 3.25 : 2.62
    const side = third ? 1.12 : narrow ? 0.7 : 1.47
    const above = third ? 1.76 : 1.91
    goal.set(
      p.x + c * -side + s * forward,
      p.y + above + 0.105 * Math.sin(time * 2.42) + 0.17 * burst,
      p.z + s * -side - c * forward,
    )
    goal.y = Math.max(goal.y, surface(goal.x, goal.z) + 0.59)
    if (engine.world.blocked(goal.x, goal.y - 0.23, goal.z)) {
      goal.set(p.x - c * 0.45, p.y + 2.16, p.z - s * 0.45)
    }
    const dist = root.position.distanceToSquared(goal)
    const reset = !root.visible || dist > 8 ** 2 || dt === 0
    rest.copy(root.position)
    if (reset) root.position.copy(goal)
    else root.position.lerp(goal, 1 - Math.exp(-dt * (speed > 12 ? 12 : 7.5)))
    const want = (third || speed > 0.7 || burst > 0.1 ? Math.PI : -0.33) - p.yaw
    const delta = Math.atan2(Math.sin(want - heading), Math.cos(want - heading))
    heading += reset ? delta : delta * (1 - Math.exp(-5.6 * dt))
    const bank = reset
      ? 0
      : T.MathUtils.clamp((root.position.x - rest.x) * c + (root.position.z - rest.z) * s, -1, 1)
    drifting += (bank - drifting) * (1 - Math.exp(-6 * dt))
    root.rotation.set(0, heading, 0)
    root.scale.setScalar(
      (third ? 1.02 : narrow ? 0.59 : 0.74) *
        (form === 3 ? 0.86 : form === 2 && id === 'owl' ? 0.92 : 1),
    )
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
