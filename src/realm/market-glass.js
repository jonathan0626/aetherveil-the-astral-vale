// One shared glass atlas. Windows occupy the left tile and lanterns the right.
export function marketGlass(g, random) {
  g.save()
  g.scale(0.5, 1)
  for (const lamp of [false, true]) {
    g.save()
    g.beginPath()
    g.rect(0, 0, 512, 512)
    g.clip()
    const light = g.createRadialGradient(245, 282, 15, 250, 260, 321)
    light.addColorStop(0, '#fff8d0')
    light.addColorStop(0.52, lamp ? '#ffd374' : '#ffd889')
    light.addColorStop(0.83, '#d27939')
    light.addColorStop(1, '#7c3624')
    g.fillStyle = light
    g.fillRect(0, 0, 512, 512)
    const frame = '#301b22'
    function outline(width, color = frame) {
      g.lineWidth = width
      g.strokeStyle = color
      g.stroke()
    }
    function disc(x, y, r, tone, width) {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fillStyle = tone
      g.fill()
      outline(width)
    }
    function diamond(x, y, w, h, tone, stroke) {
      g.beginPath()
      g.moveTo(x - w, y)
      g.lineTo(x, y - h)
      g.lineTo(x + w, y)
      g.lineTo(x, y + h)
      g.closePath()
      g.fillStyle = tone
      g.fill()
      outline(stroke, '#773920')
    }
    if (lamp) {
      for (const y of [64, 448]) {
        for (let i = 0; i < 8; i++) diamond(32 + i * 64, y, 33, 19, '#ab431b', 4)
        for (const dy of [-26, 24]) {
          g.fillStyle = frame
          g.fillRect(0, y + dy, 512, 6)
        }
      }
      diamond(256, 256, 126, 144, '#f2963999', 6)
      diamond(256, 256, 99, 126, '#ffdc7b', 4)
      diamond(256, 256, 51, 100, '#fffad4', 4)
      for (const x of [0, 512]) {
        diamond(x, 256, 85, 82, '#c05d1f', 8)
        for (const y of [93, 419]) diamond(x, y, 90, 91, '#ad4822', 8)
      }
    } else {
      for (let j = 0; j < 11; j++)
        for (let i = 0; i <= 6; i++) {
          const x = i * 92 - 20 + (j % 2) * 46
          diamond(x, j * 57, 46, 57, random() < 0.42 ? '#fffcb41c' : '#99432216', 3)
        }
      for (const x of [132, 380]) {
        g.beginPath()
        g.moveTo(x - 108, 500)
        g.lineTo(x - 108, 239)
        g.bezierCurveTo(x - 108, 163, x - 54, 147, x, 115)
        g.bezierCurveTo(x + 54, 147, x + 108, 163, x + 108, 239)
        g.lineTo(x + 108, 500)
        outline(20)
        outline(5, '#bb7835')
        diamond(x, 265, 38, 68, '#c17232', 4)
        diamond(x, 265, 29, 54, '#275261', 5)
        diamond(x, 265, 15, 37, '#ffe49b', 3)
        for (const y of [150, 378]) disc(x, y, 6, '#f2b152', 3)
      }
      g.fillStyle = frame
      g.fillRect(245, 106, 22, 404)
      g.fillRect(0, 96, 512, 14)
      for (const x of [64, 140, 372, 448]) diamond(x, 55, 38, 34, '#477474', 7)
      disc(256, 95, 75, '#28606a', 10)
      disc(256, 95, 59, '#c38539', 6)
      for (let i = 0; i < 8; i++) {
        g.save()
        g.translate(256, 95)
        g.rotate((i * Math.PI) / 4)
        diamond(0, -32, 13, 23, '#fff9b5', 4)
        g.restore()
      }
      disc(256, 95, 13, '#ffed9a', 4)
      const pools = g.createLinearGradient(0, 0, 0, 512)
      pools.addColorStop(0, '#310d24a8')
      pools.addColorStop(0.38, '#2e142300')
      pools.addColorStop(0.8, '#4c192000')
      pools.addColorStop(1, '#7b24158c')
      g.fillStyle = pools
      g.fillRect(0, 0, 512, 512)
    }
    for (let i = 0; i < 3800; i++) {
      g.fillStyle = i % 2 ? '#fffedf24' : '#54231018'
      g.fillRect(random() * 512, random() * 512, 1 + random() * 4, 1 + random() * 3)
    }
    g.strokeStyle = frame
    g.lineWidth = lamp ? 41 : 25
    g.strokeRect(0, 0, 512, 512)
    g.restore()
    g.translate(512, 0)
  }
  g.restore()
}

// Match the housing's six corners so the ribs stay attached as it sways.
export function lanternGlass(panel, x, y, z, unit) {
  function rim(i, h, r) {
    const a = ((i - 0.5) * Math.PI) / 3
    return [x + Math.sin(a) * unit * r, y + h * unit, z + Math.cos(a) * unit * r]
  }
  for (let i = 0; i < 6; i++) {
    panel(
      'panes',
      0xfff1dd,
      rim(i, -0.15, 0.16),
      rim(i + 1, -0.15, 0.16),
      rim(i + 1, 0.21, 0.21),
      rim(i, 0.21, 0.21),
      1,
      1,
      0.86,
      1.1,
      0.5,
    )
  }
}
