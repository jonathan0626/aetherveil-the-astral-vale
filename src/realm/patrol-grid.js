// Patrols have fixed homes and bounded leashes. Index those homes once, not
// the moving bodies every frame. The same structure serves small feeding
// grounds, the village routes and the much wider combat catchment.
export function homeGrid(items, width, position = (a) => a.home) {
  const cells = new Map()
  for (let i = 0; i < items.length; i++) {
    const { x, z } = position(items[i])
    const k = Math.floor(x / width), j = Math.floor(z / width)
    if (!cells.has(k)) cells.set(k, new Map())
    const column = cells.get(k)
    if (!column.has(j)) column.set(j, [])
    column.get(j).push(i)
  }
  return (p, r, visit) => {
    const x1 = Math.floor((p.x + r) / width)
    const z0 = Math.floor((p.z - r) / width), z1 = Math.floor((p.z + r) / width)
    for (let x = Math.floor((p.x - r) / width); x <= x1; x++) {
      const column = cells.get(x)
      if (!column) continue
      for (let z = z0; z <= z1; z++) {
        const cell = column.get(z)
        if (cell) for (const i of cell) visit(items[i], i)
      }
    }
  }
}

const stride = 12
const homeDistance = (a, p) => (a.home.x - p.x) ** 2 + (a.home.z - p.z) ** 2

// A sleeping patrol can walk away from its home. Include the full chase
// leash as well as the distance between refreshes. Outstanding fights,
// returns, calls and respawns stay live even across a fast travel.
export function patrolGrid(enemies, wildlife, groundRange, skyRange) {
  const all = [...enemies, ...wildlife]
  const query = homeGrid(all, 112)
  const ground = [], sky = [], targets = []
  const indices = []
  const centre = { x: Infinity, z: Infinity }
  const land = groundRange + 60 + stride, air = skyRange + 12 + stride
  function include(e, i) {
    if (homeDistance(e, centre) > (e.ground ? land : air) ** 2) return
    indices.push(i)
  }
  const byIndex = (a, b) => a - b
  function refresh(p, active) {
    if ((p.x - centre.x) ** 2 + (p.z - centre.z) ** 2 < stride ** 2) return
    centre.x = p.x
    centre.z = p.z
    let count = 0
    for (const i of indices) {
      const e = all[i]
      const busy = e.returning || (e.ground
        ? e.hunting || !e.alive || e.meal || e.response
        : e.gate === active)
      if (homeDistance(e, p) <= (e.ground ? land : air) ** 2) continue
      if (busy) indices[count++] = i
      else {
        if (e.ground) e.trail = null
        else e.glide = null
      }
    }
    indices.length = count
    query(p, Math.max(land, air), include)
    // Preserve hit-test ties and the order of simultaneous attack cues.
    indices.sort(byIndex)
    ground.length = sky.length = targets.length = 0
    for (const i of indices) {
      const e = all[i]
      targets.push(e)
      if (e.ground) ground.push(e)
      else sky.push(e)
    }
  }
  return { refresh, ground, sky, targets }
}
