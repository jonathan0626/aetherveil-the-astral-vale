// The atlas already knows the roads. This small, local search only runs
// inside one terrace, while explicitly following a star and after a straight
// approach failed. Use the same posts and headroom as walking, with a little
// extra shoulder room once the player has stepped away from a wall.
const stride = 0.8, width = 121, mid = (width - 1) / 2, start = (width * width - 1) / 2
const steps = [1, -1, width, -width, width+1, width-1, -width+1, -width-1]
const limit = 320
const square = (x, z) => x*x + z*z

export function lastMile(world) {
  let x, z, y, gx, gz, last, next = -1, plan
  let parent, fringe, cost, score
  const turns = Array.from({ length: 12 }, () => ({ x: 0, z: 0, y: 0, type: 'path' }))
  const route = { points: [], index: 0, revision: 0 }
  const cellX = i => x + (i % width - mid) * stride
  const cellZ = i => z + (Math.floor(i / width) - mid) * stride
  function clear(u, v) {
    const pad = square(u-x, v-z) < 1.3 ? 0 : 0.105
    if (world.barrier(u, y, v, 1.85, 0.32 + pad)) return false
    for (const b of world.nearby(u, v)) {
      if (y >= b.top || y + 1.85 < b.bottom) continue
      if (square(u - b.x, v - b.z) < (b.r + 0.34 + pad) ** 2) return false
    }
    return true
  }
  // The controls can be solid themselves. Stop just within reach instead
  // of asking the player to walk through a press or a stone trough.
  function sight(a, b, u, v, stop = 0) {
    const dx = u-a, dz = v-b, d = Math.hypot(dx,dz)
    if (d <= stop) return true
    const samples = Math.ceil((d - stop) / 0.28)
    const scale = (d - stop) / (d * samples)
    for (let j = 1; j <= samples; j++)
      if (!clear(a + dx*j*scale, b + dz*j*scale)) return false
    return true
  }
  function smooth(end) {
    const points = route.points
    points.length = 0
    while (end !== start && points.length < turns.length) {
      const turn = turns[points.length]
      turn.x = cellX(end)
      turn.z = cellZ(end)
      turn.y = y
      points.push(turn)
      // Shorten the staircase but keep each link in walking clearance.
      let a = parent[end]
      while (a !== start && sight(turn.x, turn.z, cellX(parent[a]), cellZ(parent[a]))) a = parent[a]
      end = a
    }
    if (end !== start) return
    points.reverse()
    points.push(last)
    route.revision++
    return route
  }
  function solve() {
    if (sight(x,z,gx,gz,1.85)) return
    if (!parent) {
      parent = new Int16Array(width * width)
      fringe = new Uint16Array(steps.length * limit)
      cost = new Float32Array(width * width)
      score = new Float32Array(width * width)
    }
    parent.fill(-1)
    parent[start] = start
    fringe[0] = start
    let size = 1
    // Greedy best-first with a small distance penalty. Mark cells on entry
    // so neither the queue nor the number of probes can grow without bound.
    for (let visited = 0; size && visited < limit; visited++) {
      let best = 0
      for (let i = 1; i < size; i++) if (score[fringe[i]] < score[fringe[best]]) best = i
      const at = fringe[best], a = cellX(at), b = cellZ(at)
      fringe[best] = fringe[--size]
      if (at !== start && sight(a,b,gx,gz,1.85)) return smooth(at)
      for (let j = 0; j < steps.length; j++) {
        const i = at + steps[j]
        if (parent[i] !== -1 || i < width || i >= parent.length - width ||
            i % width === 0 || i % width === width - 1) continue
        const u = cellX(i), v = cellZ(i)
        if (!clear(u, v)) { parent[i] = -2; continue }
        if (!sight(a, b, u, v)) continue
        parent[i] = at
        cost[i] = cost[at] + (j < 4 ? stride : stride * Math.SQRT2)
        score[i] = Math.hypot(gx-u, gz-v) + cost[i] * 0.68
        fringe[size++] = i
      }
    }
  }

  return function approach(p, point, time) {
    if (!point || p.flying || p.landing || p.court || Math.abs(p.y - point.y) > 1.7) {
      last = plan = null
      return
    }
    if (point === last) {
      // Always discard a bend once reached, even on low-refresh displays.
      if (!plan || square(plan.points[0].x-p.x, plan.points[0].z-p.z) > 0.48) {
        if (time < next || (square(p.x-x, p.z-z) < 1.44 && square(point.x-gx, point.z-gz) < 0.81))
          return plan
      }
    }
    x = p.x
    z = p.z
    y = point.y
    gx = point.x
    gz = point.z
    last = point
    next = time + 0.25
    plan = solve()
    return plan
  }
}
