import * as T from 'three'

// A fitted leather half-glove over the paw. Leave the fingertips exposed,
// and keep all of the close-view parts in the original wrist batch.
export function engraveGrip({ add, thread, shell, oval }, low) {
  const segments = low ? 14 : 20
  const strap = '#6d3528',
    gilt = '#eab361',
    lining = '#be823b',
    side = '#36232a'
  // Cross-sections follow the paw from the cuff up to the knuckles.
  function band(y, width, depth, rise = 0) {
    return [0.04 - y * 0.36, y, 0.009 + rise, width, depth]
  }
  const profile = [
    band(-0.119, 0.09, 0.081),
    band(-0.095, 0.094, 0.086),
    band(-0.066, 0.098, 0.088),
    band(-0.036, 0.097, 0.088),
    band(-0.005, 0.092, 0.081),
    band(0.024, 0.08, 0.068),
    band(0.044, 0.065, 0.05),
    band(0.052, 0.042, 0.035),
    band(0.059, 0.001, 0.001),
  ]
  shell('#413038', profile, null, 'leather', segments)
  shell(
    strap,
    [
      band(-0.063, 0.1, 0.091),
      band(-0.056, 0.102, 0.094),
      band(-0.024, 0.098, 0.092),
      band(-0.019, 0.095, 0.09),
    ],
    null,
    'leather',
    segments,
  )
  shell(lining, [band(-0.03, 0.099, 0.095), band(-0.025, 0.098, 0.094)], null, 'metal', segments)
  shell(side, [band(-0.061, 0.104, 0.095), band(-0.057, 0.104, 0.096)], null, 'leather', segments)
  // A bevelled dark plate, stitched ridge and the two visible rivets.
  for (let j = -1; j <= 1; j++) {
    const x = 0.066 + j * 0.027
    thread(
      j === 0 ? '#c08d54' : '#211c26',
      [
        [x, -0.022, 0.098 - 0.004 * j * j - 0.005 * j],
        [x - 0.008, 0.007, 0.09 - 0.004 * j * j - 0.006 * j],
        [x - 0.022, 0.025, 0.079 - 0.004 * j * j - 0.006 * j],
        [x - 0.028, 0.042, 0.061 - 0.006 * j * j - 0.007 * j],
      ],
      0.002,
      j === 0 ? 'metal' : 'leather',
      4,
    )
  }
  for (let i = 1; i <= 4; i++) {
    const angle = i * 0.28,
      z = Math.cos(angle),
      x = Math.sin(angle)
    const stud = new T.OctahedronGeometry()
      .scale(0.004, 0.004, 0.002)
      .rotateY(angle)
      .translate(0.055 + x * 0.101, -0.044, 0.009 + z * 0.094)
    add(stud, i % 2 === 0 ? gilt : side, 'metal')
  }
  oval(
    '#56352b',
    [0.026, -0.046, 0.058],
    [0.074, 0.041, 0.037],
    [0.17, 0.14, -0.67],
    'leather',
    low ? 10 : 14,
  )
  oval('#241f27', [0.053, -0.063, 0.076], [0.047, 0.033, 0.032], [0.16, 0.03, -0.72], 'leather', 12)
  const pin = new T.TorusGeometry(0.014, 0.002, 4, 12).translate(0.055, -0.066, 0.108)
  add(pin, gilt, 'metal')
  add(
    new T.OctahedronGeometry(0.012)
      .scale(0.87, 1.15, 0.51)
      .rotateZ(0.31)
      .translate(0.055, -0.066, 0.109),
    '#259fbb',
    'metal',
  )
  // Woven fluting and a line of hand-set brass studs on the cuff.
  const cuff = (angle, y, r) => [
    0.042 - y * 0.38 + r * Math.sin(angle),
    y,
    -0.026 - y * 0.3 + r * 0.87 * Math.cos(angle),
  ]
  for (let j = -3; j < 4; j++) {
    const theta = j * 0.41
    if (Math.abs(j) === 2) {
      const stone = new T.OctahedronGeometry().scale(0.008, 0.015, 0.005).rotateY(theta)
      stone.translate(...cuff(theta, -0.139, 0.105))
      add(stone, gilt, 'metal')
    }
    if (low && j % 2 !== 0) continue
    thread(
      j % 2 === 0 ? '#b88546' : '#4c6480',
      [
        cuff(theta, -0.218, 0.098),
        cuff(theta + 0.04, -0.246, 0.102),
        cuff(theta + 0.17, -0.334, 0.115),
        cuff(theta + 0.28, -0.48, 0.135),
        cuff(theta + 0.36, -0.8, 0.179),
      ],
      0.002,
      j % 2 === 0 ? 'metal' : 'wool',
      4,
    )
  }
  oval('#128188', [0.095, -0.138, 0.123], [0.012, 0.012, 0.01], undefined, 'metal', 8)
}
