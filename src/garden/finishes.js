// Procedural stone and leaded glass, shared by the academy buildings.
const { sin, cos } = Math,
  tau = 2 * Math.PI
export function academyFinishes({ material, canvas }) {
  // Tiny painted maps use a single set of shared materials for the whole campus.
  const joints = canvas(384, 384, (c, w) => {
    c.fillStyle = '#bb9879'
    c.fillRect(0, 0, w, w)
    for (let j = 0; j < 10; j++)
      for (let i = -1; i < 6; i++) {
        const x = i * 64 + 32 * (j % 2),
          y = (j * w) / 10
        const tint = (sin(i * 301 + j * 37) + 1) * 0.5
        c.fillStyle = ['#e5c4a0', '#e9cba8', '#dcbf9f', '#eacaaa'][Math.floor(3.99 * tint)]
        c.fillRect(x + 1, y + 1, 62, w / 10 - 2)
        c.fillStyle = '#ffeed25c'
        c.fillRect(x + 2, y + 1, 60, 1.5)
      }
  })
  const masonry = material('#efdfd0', 0.85, { map: joints })
  const panel = canvas(128, 256, (c, w, h) => {
    // A pointed fanlight and crossed leading over the mullions.
    c.fillStyle = '#17434e'
    c.fillRect(0, 0, w, h)
    const light = c.createRadialGradient(76, 162, 6, 62, 122, 139)
    light.addColorStop(0, '#ffeda6')
    light.addColorStop(0.55, '#f2ae53')
    light.addColorStop(1, '#43989f')
    c.fillStyle = light
    c.fillRect(6, 4, 116, 246)
    c.lineWidth = 4
    c.strokeStyle = '#794925'
    for (let j = -4; j < 8; j++) {
      c.beginPath()
      c.moveTo(0, j * 52)
      c.lineTo(128, j * 52 + 186)
      c.moveTo(0, j * 52)
      c.lineTo(128, j * 52 - 186)
      c.stroke()
    }
    c.lineWidth = 7
    c.strokeStyle = '#2e3851'
    c.beginPath()
    c.arc(64, 78, 33, 0, tau)
    c.stroke()
    c.fillStyle = '#ffeea7'
    c.fill()
  })
  const lattice = material('#e1e9ec', 0.36, {
    map: panel,
    emissive: '#ffe2b7',
    emissiveMap: panel,
    emissiveIntensity: 0.2,
  })
  const panes = canvas(256, 384, (c, w, h) => {
    const light = c.createRadialGradient(92, 100, 5, 132, 130, 265)
    light.addColorStop(0, '#b3f6df')
    light.addColorStop(0.4, '#469ea2')
    light.addColorStop(1, '#103245')
    c.fillStyle = light
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 38; i++) {
      c.save()
      c.translate(127 + sin(i * 2.4) * 123, 335 + sin(i * 37) * 57)
      c.rotate(0.93 * sin(i * 5))
      c.fillStyle = i % 3 ? '#134d56bb' : '#4e8b76a6'
      c.beginPath()
      c.ellipse(0, 0, 16, 32 + 48 * (1 + cos(i)), 0, 0, tau)
      c.fill()
      c.restore()
    }
    c.strokeStyle = '#f9fcd553'
    c.lineWidth = 13
    for (const y of [123, 151, 309]) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(w, y - 118)
      c.stroke()
    }
    c.strokeStyle = '#152d40'
    c.lineWidth = 9
    c.strokeRect(0, 0, w, h)
    c.beginPath()
    c.moveTo(27, h)
    c.lineTo(27, 117)
    c.quadraticCurveTo(27, 57, 128, 19)
    c.quadraticCurveTo(229, 57, 229, 117)
    c.lineTo(229, h)
    c.stroke()
    c.strokeStyle = '#d8b974'
    c.lineWidth = 4
    c.stroke()
    c.beginPath()
    c.moveTo(128, h)
    c.lineTo(128, 16)
    c.moveTo(0, 141)
    c.lineTo(w, 141)
    c.stroke()
    c.beginPath()
    c.arc(128, 94, 29, 0, tau)
    c.fillStyle = '#ffebad'
    c.fill()
    c.stroke()
  })
  const frost = material('#c5fff1', 0.26, {
    map: panes,
    emissive: '#8effec',
    emissiveMap: panes,
    emissiveIntensity: 0.14,
  })
  return {
    masonry,
    lattice,
    frost,
    night(n) {
      lattice.emissiveIntensity = 0.12 + 1.18 * n
      frost.emissiveIntensity = 0.11 + 0.6 * n
    },
  }
}
