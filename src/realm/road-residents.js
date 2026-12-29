import { keepers } from './constellations.js'

// Each workday and each quiet hour starts and finishes at the same bench.
// Stay off the instrument discs, the water and the middle of the landing lane.
const north = Math.PI, east = Math.PI / 2, west = -east
const routes = {
  marlow: [[-3.1, 4.9, east], [-3.2, 0.6, 2.2], [-6.75, 1.3, west], [-5.9, 6.3, 1]],
  fia: [[2.95, 4.9, west], [4.1, 1.1, -2.3], [2.75, 0.1, north], [3.9, 6.1, -0.8]],
  ori: [[-3.4, 5.7, 1.24], [-2.7, 1.1, 2.68], [-4.55, 2.15, north], [-4.4, 5.9, 0.4]],
  fern: [[2.7, 5.7, -1.03], [2.5, 1.1, -2.24], [3.6, 0.5, east], [3.68, 5.86, 0.8]],
  tavi: [[-2.2, 11, east], [-2.45, 5.1, 2.83], [-3.28, 6.7, west], [-2.4, 12.5, 0.84]],
  nori: [[0.86, 11.7, west], [0.83, 7.3, -2.6], [-0.84, 7.3, west], [-0.84, 11.7, east]],
  brine: [[2.28, 10.9, west], [3.91, 4.35, -2.71], [5.4, 5.02, east], [4.25, 8.6, -0.1]],
  rivet: [[2.24, 13.6, -1.15], [3.62, 7.18, 2.48], [6.04, 7.49, 2.54], [4.66, 12.3, east]],
}

function circuit(stations, quiet) {
  const [bench, work, watch, edge] = stations
  const hold = (t, [x, z, yaw], action) => [t, x, z, action, yaw]
  const leave = (t, [x, z]) => [t, x, z]
  return quiet
    ? [hold(0, bench, 'rest'), leave(19, bench), hold(23, edge, 'look'),
      leave(43, edge), hold(47, bench, 'rest'), leave(60, bench)]
    : [hold(0, bench, 'rest'), leave(4, bench), hold(10, work, 'work'), leave(26, work),
      hold(30, watch, 'look'), leave(37, watch), hold(44, edge, 'work'), leave(52, edge),
      hold(56, bench, 'rest'), leave(60, bench)]
}

// Share the field crew's static spatial index. No extra world scan or timer.
export function roadResidents(stops, resident) {
  return keepers.map(keeper => {
    const { id, home, en, zh, hue, role, start, end } = keeper
    const stations = routes[id]
    const actor = resident({
      id, en, zh, hue, role, start, end, keeper, offDuty: false,
      legs: stops(circuit(stations, false), home), camp: stops(circuit(stations, true), home),
    }, home)
    return { home, team: [actor] }
  })
}
