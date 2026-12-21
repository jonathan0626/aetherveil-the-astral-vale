// Monitor active frames only. No GPU readback, so sampling never stalls the render thread.
export const qualities = ['auto', 'smooth', 'detail']
export function pixelBudget(w, h, dpr, low, mode, scale = 1) {
  const maxPixels = low ? 1_350_000 : 2_900_000
  const native = Math.min(dpr || 1, low ? 1.65 : 2, Math.sqrt(maxPixels / (w * h)))
  if (mode === 'smooth') return Math.min(1.12, native * 0.83)
  return native * (mode === 'detail' ? 1 : scale)
}

// Time-based windows keep the response comparable at 60, 90 and 120 Hz.
// Require sustained headroom before stepping back up to avoid oscillation.
export function createPacer() {
  let scale = 1,
    seconds = 0,
    frames = 0,
    slow = 0,
    headroom = 0,
    settle = 0
  function reset(warmup = 0.4) {
    seconds = frames = headroom = slow = 0
    settle = warmup
  }
  function sample(dt) {
    if (!(dt > 0) || dt > 0.45) return false
    if (settle > 0) {
      settle -= dt
      return false
    }
    seconds += dt
    frames++
    if (dt > 0.023) slow++
    if (seconds < 0.85) return false
    const mean = seconds / frames,
      fraction = slow / frames
    headroom = mean < 0.018 && fraction < 0.08 ? headroom + seconds : 0
    seconds = frames = slow = 0
    const previous = scale
    if (mean > 0.024 && fraction > 0.35) scale = Math.max(0.68, scale - 0.12)
    else if (headroom >= 4) scale = Math.min(1, scale + 0.08)
    if (Math.abs(previous - scale) < 1e-5) return false
    reset(0.9)
    return true
  }
  return {
    sample,
    reset,
    get scale() {
      return scale
    },
  }
}

// Screen-relative framing with a critically damped look-ahead. Filter only
// the offset: a rapid turn can't drag the pilot beyond the viewport.
export function chase() {
  let first = true
  function axis() {
    let value = 0,
      velocity = 0
    return (goal, dt, rate) => {
      if (first) {
        value = goal
        velocity = 0
        return goal
      }
      const gap = value - goal,
        k = velocity + rate * gap,
        falloff = Math.exp(-rate * dt)
      value = goal + (gap + k * dt) * falloff
      velocity = (velocity - rate * k * dt) * falloff
      return value
    }
  }
  const x = axis(),
    y = axis(),
    z = axis(),
    zoom = axis()
  const current = { x: 0, y: 0, z: 0, zoom: 1 }
  const limit = (offset, bound) => Math.max(-bound, Math.min(bound, offset))
  return {
    reset() {
      first = true
    },
    update(f, dt, reduced = false) {
      const g = f.target ?? f,
        forward = reduced ? 0 : 0.09
      const lead = f.course ? 1 : 0.72
      current.x = f.x + x(limit((g.x - f.x) * 0.405 * lead + f.vx * forward, 3.2), dt, 8.6)
      current.z = f.z + z(limit((g.z - f.z) * 0.44 * lead + f.vz * forward, 3.75), dt, 8.6)
      current.y = y(f.y + 0.46 + limit((g.y - f.y) * 0.31 * lead, 1.55), dt, 13)
      current.zoom = zoom(f.boosting && !reduced ? 1.075 : 1, dt, 9)
      first = false
      return current
    },
  }
}
