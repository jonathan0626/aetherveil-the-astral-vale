import * as T from 'three'

// The central casting, lip and lamp pedestal are shared by every station.
// All profiles are ordered from bottom to top, along the axis of the post.
function turned(profile, segments = 8) {
  return new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    segments,
  )
}

export function paintLampPool(c) {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,225,165,.65)')
  g.addColorStop(0.4, 'rgba(255,207,125,.23)')
  g.addColorStop(1, 'rgba(255,207,125,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  c.strokeStyle = 'rgba(255,218,135,.55)'
  for (const r of [16, 19]) {
    c.lineWidth = r === 16 ? 0.9 : 1.5
    c.beginPath()
    c.arc(64, 64, r, 0, Math.PI * 2)
    c.stroke()
  }
}

export function createParkFixtures({ add, m, glass }) {
  const foot = turned([
    [0.15, 0],
    [0.15, 0.052],
    [0.12, 0.087],
    [0.097, 0.087],
    [0.087, 0.154],
  ])
  // A faceted lantern blooms out of its stem. Four bent guards curve
  // around the glass and meet the turned cap without hiding its warm core.
  const stem = turned([
    [0.105, 0.13],
    [0.105, 0.28],
    [0.066, 0.36],
    [0.037, 1.82],
    [0.059, 1.94],
    [0.122, 2.04],
  ])
  const socket = turned([
    [0.068, 1.937],
    [0.138, 2.028],
    [0.138, 2.076],
    [0.1, 2.135],
  ])
  const globe = turned(
    [
      [0.088, 2.092],
      [0.164, 2.225],
      [0.188, 2.47],
      [0.141, 2.58],
    ],
    12,
  )
  const brim = turned(
    [
      [0.155, 2.54],
      [0.262, 2.555],
      [0.262, 2.597],
      [0.238, 2.605],
    ],
    12,
  )
  const dome = turned(
    [
      [0.245, 2.595],
      [0.18, 2.66],
      [0.104, 2.698],
      [0.041, 2.757],
    ],
    12,
  )
  const finial = turned([
    [0.052, 2.737],
    [0.064, 2.78],
    [0.038, 2.82],
    [0, 2.892],
  ])
  const rib = new T.TubeGeometry(
    new T.CatmullRomCurve3([
      new T.Vector3(0.12, 2.045, 0),
      new T.Vector3(0.205, 2.27, 0),
      new T.Vector3(0.222, 2.43, 0),
      new T.Vector3(0.19, 2.575, 0),
    ]),
    5,
    0.016,
    4,
  )
  function lantern(x, z) {
    const p = [x, 0, z]
    add(foot, m.brass, p)
    add(stem, m.dark, p)
    add(socket, m.brass, p)
    add(globe, glass, p)
    add(brim, m.brass, p)
    add(dome, m.dark, p)
    add(finial, m.brass, p)
    for (let i = 0; i < 4; i++) add(rib, m.dark, p, [0, ((i + 0.5) * Math.PI) / 2, 0])
  }
  return { lantern }
}
