import { clearance, parkGate } from '../garden/layout.js'

// World-space metres, measured at the saddle. Leave room for both the
// rider and the lower edge of a hoop, even if a landmark changes height.
function point([x, y, z]) {
  return { x, y: Math.max(y, clearance(x, z) + 0.9), z }
}

export const start = point([parkGate.x, 2.6, parkGate.arrivalZ])

function course(id, gold, silver, positions) {
  return { id, gold, silver, rings: positions.map(point) }
}

export const courses = [
  // The five original park checkpoints, following the outer garden path.
  course('orbit', 9, 15, [
    [-7.2, 2.6, 1.1],
    [-6.2, 5.7, -5.4],
    [0.8, 7.4, -6],
    [6.5, 4.3, -2.1],
    [6.5, 3.1, 6],
  ]),
  // Two crossing arcs. Accelerate across the fountain between the turns.
  course('weave', 13, 23, [
    [4, 3.1, 5.8],
    [8.8, 2.4, 1.2],
    [6.7, 4.4, -4.4],
    [2, 6.8, -6.2],
    [-5.1, 4.3, 4.7],
    [-8.1, 5.3, -0.6],
    [-5.4, 6.2, -6.2],
    [1.5, 3.3, 6],
  ]),
  // Long diagonals, a bank around the clock tower, then a dive to the gate.
  course('comet', 26, 40, [
    [0, 5.5, 3.8],
    [-8.7, 6.6, -4.7],
    [-4.6, 8.1, -10],
    [5.2, 6.3, -8.1],
    [10.2, 3.5, 0.7],
    [5.8, 4.3, 7.5],
    [-5, 7.2, -1.6],
    [-9, 5.4, 5],
    [-3.9, 3, 8.8],
    [7.5, 5.8, -3],
    [0.8, 7, -6.9],
    [0, 2.8, 8],
  ]),
]

// A fresh set for each outing. Free flight continues after the last star.
export function scatterStars() {
  return [
    [2.8, 2.4, 7.4],
    [9, 5.4, 9],
    [9.7, 2.3, 3],
    [5, 3.5, 0],
    [9.6, 6.1, -7],
    [4, 5.8, -8.8],
    [-4.6, 8.1, -10],
    [-10, 6.3, -4],
    [-5, 4.2, -2.4],
    [-9.5, 5.6, 4.6],
    [-5.5, 5.5, 8.8],
    [0, 6.5, 0],
  ].map((p) => ({ ...point(p), collected: false }))
}

export function medal(id, seconds) {
  const race = courses.find((c) => c.id === id)
  if (!race || !Number.isFinite(seconds) || seconds <= 0) return null
  if (seconds <= race.gold) return 'gold'
  if (seconds <= race.silver) return 'silver'
  return 'bronze'
}
