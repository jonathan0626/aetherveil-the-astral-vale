import { habitatBudget } from './frame-budget.js'

// Metre cells on the walkable inner terrace. Inserts meet earlier bodies in
// their nine neighbouring cells only. Broad-phase storage is shared across
// all three districts and reused even at the highest refresh rates.
export function terraceSpacing() {
  const heads = new Uint8Array(16 * 16)
  const links = new Uint8Array(habitatBudget.slots)
  let crowded
  function push(a, x, z) {
    a.x += x
    a.z += z
    if (!a.pace) {
      a.tx = a.x
      a.tz = a.z
    }
  }
  function avoidVisitor(a, b) {
    const p = b.pilot
    if (!b.grounded || a.y - p.y > 1.82 + a.kind.size || p.y - a.y > 0.65) return
    const x = a.x - p.x, z = a.z - p.z
    const clearance = a.kind.size + 0.34
    const gap = x * x + z * z
    if (gap >= clearance * clearance) return
    // Give way to boots even between decisions. A walker can surprise a
    // sleeping animal or pass through the middle of two fleeing neighbours.
    const d = Math.sqrt(gap)
    const amount = clearance - d
    let tx = a.x + (d ? x / d : 1) * amount
    let tz = a.z + (d ? z / d : 0) * amount
    // At the very edge yield sideways, into the open part of the terrace.
    if (Math.abs(tx - b.home.x) > 4.4) {
      tx = a.x
      tz = p.z + (a.z < b.home.z - 6.6 ? clearance : -clearance)
    } else if (tz > b.home.z - 3 || tz < b.home.z - 10.25) {
      tz = a.z
      tx = p.x + (a.x < b.home.x ? clearance : -clearance)
    }
    push(a, tx - a.x, tz - a.z)
    crowded = true
  }
  function separate(a, other) {
    if (a.target === other || other.target === a) return
    const vertical = Math.abs(a.lift - other.lift)
    const space = a.kind.size + other.kind.size + 0.07
    if (vertical >= space) return
    const dx = a.x - other.x, dz = a.z - other.z
    const gap = dx * dx + dz * dz
    const limit = space * space - vertical * vertical
    if (gap >= limit) return
    const d = Math.sqrt(gap)
    const correction = Math.sqrt(limit) - d
    const nx = d ? dx / d : 1, nz = d ? dz / d : 0
    const weight = a.pace && !other.pace ? 1 : !a.pace && other.pace ? 0 : 0.5
    const x = correction * nx, z = correction * nz
    push(a, x * weight, z * weight)
    push(other, x * (weight - 1), z * (weight - 1))
    if (correction > 0.002) crowded = true
  }
  function pass(b) {
    crowded = false
    heads.fill(0)
    const animals = b.animals
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i]
      if (!a.live || a.emerging) continue
      avoidVisitor(a, b)
      const cell = Math.floor(a.x - b.home.x + 8) + 16 * Math.floor(a.z - b.home.z + 13)
      for (let j = cell - 16; j <= cell + 16; j += 16)
        for (let k = j - 1; k <= j + 1; k++)
          for (let n = heads[k]; n; n = links[n - 1]) separate(a, animals[n - 1])
      links[i] = heads[cell]
      heads[cell] = i + 1
    }
  }
  return (b) => {
    pass(b)
    // A correction can move a third body across a cell edge. Only revisit
    // an actual contact, with a hard cap even at a crowded feeding spot.
    if (crowded) pass(b)
  }
}
