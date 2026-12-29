import { clamp, seals, sites, surface, tracks } from './valley.js'

const sq = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const key = (x, z) => x + ',' + z
const bridge = [[0, -80.5], [0, -63], [0, 86]]
// The old painted road runs up to the middle of each shrine. A walker
// passes beside its plinth instead. The same adjusted junction is shared
// by every road that enters it. Leave terrain and existing saves untouched.
const junctions = {
  '-60,-317': [-58, -315],
  '312,-33': [312, -30.5],
  '-217,235': [-219, 233],
  '-72,-135': [-70, -133],
  '-121,6': [-124, 6],
  '-76,148': [-76, 150.5],
  '113,92': [116, 95],
  '136,-87': [139, -87],
  '120,-1810': [120, -1786],
}
const bends = {
  '54,-68/0,-63': [[30, -62.8], [14, -62]],
  '66,196/112,162': [[85, 185]],
  // Round the wisteria roots, then rejoin the graded path before it descends.
  '-121,6/-104,-45': [[-125, -4], [-117, -9]],
}

function survey() {
  const nodes = [], edges = [], index = new Map()
  function vertex([x, z]) {
    const id = key(x, z)
    if (index.has(id)) return index.get(id)
    const node = { x, z, id: nodes.length, links: [] }
    index.set(id, node)
    nodes.push(node)
    return node
  }
  for (const line of [...tracks, bridge]) {
    let previous
    function join(coords) {
      const node = vertex(coords)
      if (previous && previous !== node) {
        const d2 = sq(previous, node), length = Math.sqrt(d2)
        edges.push({ a: previous, b: node, d2, span: line === bridge })
        previous.links.push({ node, length })
        node.links.push({ node: previous, length })
      }
      previous = node
    }
    for (let i = 0; i < line.length; i++) {
      const [x, z] = line[i], id = key(x, z)
      join(junctions[id] || line[i])
      // The two routes from the grove and the market share their initial
      // vertex. Apply the bypass only to the obstructed outgoing branch.
      const next = line[i + 1]
      const turn = next && bends[id + '/' + key(next[0], next[1])]
      if (turn) for (const bend of turn) join(bend)
    }
  }
  return { nodes, edges }
}

function foot(p, a, b, lengthSq) {
  return clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / lengthSq, 0, 1)
}

function nearest(p, edges) {
  let best, bestSq = Infinity
  for (const edge of edges) {
    const { a, b, d2 } = edge
    // A person below the parapet cannot step sideways onto the bridge.
    if (edge.span && Math.abs(p.x) > 4.6 && p.z >= -60 && p.z <= 54) continue
    const t = foot(p, a, b, d2)
    const x = a.x + t * (b.x - a.x), z = a.z + t * (b.z - a.z)
    const d = (x - p.x) ** 2 + (z - p.z) ** 2
    if (d < bestSq) {
      bestSq = d
      best = { x, z, edge }
    }
  }
  return best
}

// Connect both ends to the middle of a road, not just to the nearest
// junction. This is important on the long, sparsely sampled ridge paths.
function shortest(nodes, start, end) {
  if (start.edge === end.edge) return []
  const frontier = new Set(), costs = new Float64Array(nodes.length).fill(Infinity)
  const parent = new Array(nodes.length)
  let final
  for (const n of [start.edge.a, start.edge.b]) {
    costs[n.id] = Math.sqrt(sq(start, n))
    frontier.add(n)
  }
  while (frontier.size) {
    let current, score = Infinity
    for (const n of frontier) {
      const bound = costs[n.id] + Math.sqrt(sq(n, end))
      if (bound < score) {
        current = n
        score = bound
      }
    }
    if (!current) break
    if (current === end.edge.a || current === end.edge.b) {
      final = current
      break
    }
    frontier.delete(current)
    for (const { node, length } of current.links) {
      const cost = costs[current.id] + length
      if (cost >= costs[node.id]) continue
      costs[node.id] = cost
      parent[node.id] = current
      frontier.add(node)
    }
  }
  if (!final) return null
  const path = []
  for (let n = final; n; n = parent[n.id]) path.push(n)
  return path.reverse()
}

function destination(site) {
  if (site === seals[0]) return { x: 0, z: -80.5 }
  const adjusted = junctions[key(site.x, site.z)]
  if (adjusted) return { x: adjusted[0], z: adjusted[1] }
  return { x: site.x, z: site.z + (site.entry ?? 0) }
}

let network
export function planTrail(p, site) {
  if (!sites.includes(site) || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null
  const { nodes, edges } = (network ??= survey())
  const exit = destination(site)
  const start = nearest(p, edges), end = nearest(exit, edges)
  const path = shortest(nodes, start, end)
  if (!path) return null
  const points = []
  let length = 0
  function append(v) {
    if (points.length) {
      const d = Math.sqrt(sq(v, points.at(-1)))
      if (d < 0.01) return
      length += d
    }
    points.push({ x: v.x, z: v.z, y: surface(v.x, v.z), along: length, type: 'path', hue: site.hue })
  }
  append(p)
  if (sq(p, exit) > 8 ** 2) {
    append(start)
    for (const n of path) append(n)
    append(end)
  }
  append(exit)
  return { points, site, length, direct: Math.sqrt(sq(p, exit)), index: 1, retry: 0 }
}

// Include the remaining turns without scanning the route on every frame.
export function trailRemaining(route, p) {
  const next = route.points[route.index]
  return next ? Math.sqrt(sq(p, next)) + (route.length - next.along) : 0
}

// No search or allocation on the normal frame path. Follow the next
// surveyed bend, with a cooldown for rejoining after a detour or a flight.
export function advanceTrail(route, p, now) {
  if (!route || p.court || p.flying || p.landing) return route
  const { points, site } = route
  if (p.onGround && sq(p, points.at(-1)) < 2.8 ** 2 && Math.abs(p.y - points.at(-1).y) < 1.2) return null
  while (route.index < points.length - 1 && sq(p, points[route.index]) < 3 ** 2) route.index++
  if (now < route.retry) return route
  route.retry = now + 1
  const b = points[route.index]
  if (b) {
    const a = points[route.index - 1], t = foot(p, a, b, sq(a, b))
    const dx = p.x - a.x - t * (b.x - a.x), dz = p.z - a.z - t * (b.z - a.z)
    if (dx * dx + dz * dz < 13 ** 2) return route
  }
  const next = planTrail(p, site)
  if (next) next.retry = now + 2
  return next
}
