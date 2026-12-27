// Enamel and brass tesserae at the crossing of the two market streets.
// Paint the fine tracery once. Mipmaps keep the graduations quiet in flight.
export function guildDial(c) {
  const turn = 2 * Math.PI
  const navy = '#16253e',
    gold = '#ffda85',
    brass = '#bc7844',
    ivory = '#fff2c8'
  c.translate(256, 256)
  c.lineJoin = 'round'

  function ring(radius, fill, width = 0, edge = gold) {
    c.beginPath()
    c.arc(0, 0, radius, 0, turn)
    c.fillStyle = fill
    c.fill()
    if (width) {
      c.strokeStyle = edge
      c.lineWidth = width
      c.stroke()
    }
  }
  function facet(fill, ...points) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  function repeat(n, fn) {
    c.save()
    for (let i = 0; i < n; ++i) {
      fn(i)
      c.rotate(turn / n)
    }
    c.restore()
  }

  ring(253, '#503027')
  ring(250, brass)
  ring(245, navy, 2, ivory)
  ring(239, '#5e302c', 1.5)
  repeat(48, (i) => {
    c.beginPath()
    c.arc(0, 0, 235, -0.061, 0.061)
    c.arc(0, 0, 217, 0.061, -0.061, true)
    c.closePath()
    c.fillStyle = i % 2 ? '#9d473e' : '#165777'
    c.fill()
    c.strokeStyle = gold
    c.lineWidth = 1.3
    c.stroke()
    facet(i % 2 ? gold : ivory, [219, 0], [226, -4], [233, 0], [226, 4])
  })
  ring(214, brass, 1.5, ivory)
  const blue = c.createRadialGradient(0, 0, 8, 0, 0, 210)
  blue.addColorStop(0, '#367a88')
  blue.addColorStop(0.66, '#173c58')
  blue.addColorStop(1, '#142038')
  ring(209, blue)
  repeat(120, (i) => {
    c.fillStyle = i % 5 ? brass : gold
    c.fillRect(i % 5 ? 200 : 192, -0.92, i % 5 ? 5 : 13, 1.84)
  })
  // Overlapping petals and tiny evening stars between the compass points.
  repeat(16, (i) => {
    c.beginPath()
    c.ellipse(95, 0, 89, 32, 0, 0, turn)
    c.strokeStyle = i % 2 ? '#e6b272' : '#c58c5f'
    c.lineWidth = 1.5
    c.stroke()
    c.rotate(turn / 32)
    facet(gold, [159, 0], [174, -2], [178, -10], [181, -2], [192, 0], [181, 2], [178, 10], [174, 2])
    c.rotate(-turn / 32)
  })
  ring(143, '#1449676e', 1.8)
  ring(133, '#111a2a62', 1.3, brass)
  repeat(16, (i) => {
    const radius = i % 2 ? 124 : i % 4 ? 169 : 201
    facet(navy, [radius + 4, 0], [44, -22], [0, 0], [44, 22])
    facet(i % 2 ? '#83d1c8' : ivory, [radius, 0], [45, -18], [0, 0])
    facet(i % 2 ? '#397ea1' : '#ce853f', [radius, 0], [45, 18], [0, 0])
    facet(i % 2 ? '#b2f5df' : gold, [radius, 0], [45, 3], [0, 0])
  })
  ring(52, navy, 3)
  ring(45, '#624335', 1, ivory)
  repeat(12, () => facet(gold, [43, 0], [31, -6], [23, 0], [31, 6]))
  const opal = c.createRadialGradient(-11, -12, 1, 0, 0, 27)
  opal.addColorStop(0, '#fff4dc')
  opal.addColorStop(0.38, '#86fff2')
  opal.addColorStop(0.72, '#2986af')
  opal.addColorStop(1, '#132d60')
  ring(26, opal, 2, ivory)
}
