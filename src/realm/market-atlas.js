import {
  marketPlan,
  marketSigns,
  signs,
  favorGlyph,
  favorColors,
  streetScale,
} from './market-plan.js'
import { village } from './valley.js'
import { voices } from './market-lines.js'
import { favorPhase } from './market-favors.js'
import { hasCutting } from './mint-site.js'
import { activityName, shift } from './street-life.js'
import { dial } from './daylight.js'

const ink = '#071527',
  gold = '#ffdb93',
  paper = '#fff0cf'
const scale = 10
const tau = 2 * Math.PI
let base

function ring(g, x, y, radius, fill, stroke, width = 1.5) {
  g.beginPath()
  g.arc(x, y, radius, 0, tau)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.lineWidth = width
    g.strokeStyle = stroke
    g.stroke()
  }
}

function line(g, d, color, width = 1.5) {
  g.lineWidth = width
  g.strokeStyle = color
  g.stroke(new Path2D(d))
}

// One survey for both maps. Here the high street fits between two gate
// lanterns, with enough margin for a compass rose and the keepers' names.
function streets() {
  const layer = document.createElement('canvas')
  layer.width = layer.height = 1200
  const g = layer.getContext('2d')
  g.setTransform(2, 0, 0, 2, 600, 600)
  const density = 6
  const ground = marketPlan(density, false)
  const pixels = scale / (density * streetScale)
  const w = ground.width * pixels,
    h = ground.height * pixels
  g.fillStyle = '#0b1b30'
  g.fillRect(-300, -300, 600, 600)
  g.drawImage(ground, -w / 2, -h / 2, w, h)
  const shade = g.createRadialGradient(0, 0, 60, 0, 0, 310)
  shade.addColorStop(0, '#06102211')
  shade.addColorStop(0.6, '#081c32aa')
  shade.addColorStop(1, '#08172c')
  g.fillStyle = shade
  g.fillRect(-300, -300, 600, 600)
  g.lineCap = g.lineJoin = 'round'
  for (let i = 0; i < 4; i++) {
    g.rotate(tau / 4)
    line(g, 'M-283 -168V-245L-245 -283H-168 M-281 -270V-281H-270', '#d0ae75')
    line(g, 'M-275 -225V-241L-241 -275H-225', '#7299a8')
    ring(g, -264, -264, 4, gold)
    ring(g, -264, -264, 9, null, '#c39769')
  }
  for (const side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    for (const dir of [-1, 1]) {
      g.save()
      g.scale(1, dir)
      for (const [x, z, w, d] of [
        [57, 71, 67, 67],
        [60, 156, 62, 70],
        [160, 72, 68, 74],
      ]) {
        g.save()
        g.translate(x, z)
        const ridge = d / 2
        line(
          g,
          'M0 0L14 ' +
            ridge +
            'H' +
            (w - 14) +
            'L' +
            w +
            ' 0 M0 ' +
            d +
            'L14 ' +
            ridge +
            ' M' +
            w +
            ' ' +
            d +
            'L' +
            (w - 14) +
            ' ' +
            ridge,
          '#b995696b',
          2,
        )
        for (let j = 12; j < w - 8; j += 8) line(g, 'M' + j + ' 4V' + (d - 4), '#8aa5cc24', 1)
        for (const j of [9, w - 12]) {
          g.fillStyle = '#edb26f9c'
          g.fillRect(j, 2, 5, 3)
        }
        g.restore()
      }
      line(g, 'M26 45V204M36 27V234', '#c397696e', 1)
      for (const t of [52, 106, 160, 214, 245]) {
        const x = t === 245 ? 40.5 : 47
        const glow = g.createRadialGradient(x, t, 1, x, t, 17)
        glow.addColorStop(0, '#ffd675aa')
        glow.addColorStop(1, '#ffb43800')
        ring(g, x, t, 17, glow)
        ring(g, x, t, 3.2, '#ffe6a9')
      }
      g.restore()
    }
    g.restore()
  }
  g.translate(-206, -200)
  for (const r of [31, 40]) ring(g, 0, 0, r, null, '#ddbd815e')
  for (let i = 0; i < 8; i++) {
    line(g, i % 2 ? 'M-2 15L0 27L2 15' : 'M-5 6L0 36L5 6', i === 4 ? gold : '#83acbc', 2)
    g.rotate(tau / 8)
  }
  ring(g, 0, 0, 5, gold)
  g.fillStyle = paper
  g.font = '700 20px Fraunces, serif'
  g.textAlign = 'center'
  g.fillText('N', 0, -47)
  return layer
}

export function streetStatus(s, host) {
  if (host.id === 'fox' && hasCutting(s)) return ['Brew your harvest', '帶回花葉調製補給']
  switch (favorPhase(s, host.id)) {
    case 'unknown':
      return ['Meet', '初次見面']
    case 'offer':
      return ['Favor offered', '可接委託']
    case 'active':
      return ['In progress', '委託中']
    case 'ready':
      return ['Collect gift', '可領取謝禮']
    case 'done':
      return ['Favor complete', '委託完成']
  }
}

const services = {
  herb: ['Remedies · Stamina & health', '藥鋪 · 體力與生命補給'],
  gem: ['Gems · Gear & bonds', '寶石坊 · 強化與羈絆'],
  inn: ['Inn · Rest until dawn', '旅店 · 休息至天亮'],
}

function card(s, mark, active, select) {
  const { host, id } = mark
  const lang = +s.zh
  const button = document.createElement('button')
  button.dataset.keeper = host.id
  button.setAttribute('aria-pressed', String(active))
  const flag = favorGlyph(s, host.id)
  button.style.setProperty('--shop', mark.color)
  button.style.setProperty('--hint', favorColors[flag] || '#c7deec')
  button.innerHTML =
    '<svg aria-hidden="true" viewBox="-10 -10 20 20"><path d="' +
    signs[id] +
    '"/></svg><strong></strong><small></small><span></span>'
  button.querySelector('strong').textContent = voices[host.id].name[lang]
  button.querySelector('small').textContent = services[id][lang]
  button.querySelector('span').textContent = streetStatus(s, host)[lang]
  button.onclick = () => select(host)
  return button
}

const seals = {
  pip: 'M-6-4H6V4H-6ZM-6-4L0 1 6-4M-6 4L-2-1M6 4L2-1',
  juniper: 'M0 0C-9 0-6-7-2-4C-2-8 3-8 2-4C8-7 8 1 0 0M0 0V6Q-5 6-5 2ZM0 5Q5 5 5 1Z',
  wick: 'M-5-3H5L0-6ZM-4-2L-3 4H3L4-2M-4 5H4M0 2Q-2 1 0-1Q2 1 0 2',
}
function neighbours(g, s, actors, selected, select, cards, pins) {
  const lang = +s.zh
  // Separate the moving pins from their nameplates. Even mid-conversation
  // two people can stand shoulder to shoulder on the same stretch of paving.
  for (const a of actors) {
    const active = a === selected
    const asleep = a.activity === 'sleep'
    const inkColor = '#' + a.hue.toString(16)
    const button = document.createElement('button')
    button.dataset.resident = a.id
    button.setAttribute('aria-pressed', String(active))
    button.style.setProperty('--shop', asleep ? '#3a4259' : '#203944')
    button.style.setProperty('--hint', asleep ? '#b9bed2' : inkColor)
    const name = s.zh ? a.zh : a.en
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="-10 -10 20 20"><path d="' +
      seals[a.id] +
      '"/></svg><strong></strong><small></small><span></span>'
    button.querySelector('strong').textContent = name
    button.querySelector('small').textContent = a.role[lang] + ' · ' + shift(a)
    button.querySelector('span').textContent = activityName(a, s.zh)
    button.onclick = () => select(a)
    cards.push(button)
    if (asleep) continue
    const x = (a.x - village.x) * scale,
      y = (a.z - village.z) * scale
    const tx = a.id === 'juniper' ? -151 : 155
    const ty = a.id === 'juniper' ? 60 : a.id === 'wick' ? 155 : -115
    g.save()
    g.strokeStyle = inkColor
    g.lineWidth = active ? 2.6 : 1.6
    g.setLineDash([4, 5])
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(tx * 0.55, y)
    g.lineTo(tx, ty)
    g.stroke()
    g.setLineDash([])
    ring(g, x, y, 8, inkColor, ink, 2)
    if (active) ring(g, x, y, 12, null, gold, 2)
    g.translate(tx, ty)
    g.beginPath()
    g.roundRect(-76, -23, 152, 46, 12)
    g.fillStyle = active ? '#41342b' : ink
    g.fill()
    g.strokeStyle = active ? gold : inkColor
    g.stroke()
    g.fillStyle = active ? gold : paper
    g.font = '700 22px Nunito, "Microsoft JhengHei",sans-serif'
    g.fillText(name, 20, 1)
    g.translate(-48, 0)
    g.scale(2.22, 2.22)
    line(g, seals[a.id], inkColor, 1.25)
    g.restore()
    for (const [u, v] of [
      [x, y],
      [tx, ty],
    ])
      pins.push({ site: a, x: 0.5 + u / 600, y: 0.5 + v / 600 })
  }
  g.font = '700 23px Nunito, sans-serif'
  g.fillStyle = gold
  g.fillText(dial(s.hour), 191, -232)
}

export function drawStreet(canvas, directory, s, p, selected, select, actors) {
  if (canvas.width !== 1200 || canvas.height !== 1200) canvas.width = canvas.height = 1200
  const g = canvas.getContext('2d')
  g.save()
  g.setTransform(2, 0, 0, 2, 600, 600)
  g.drawImage((base ??= streets()), -300, -300, 600, 600)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineCap = g.lineJoin = 'round'
  const heading = directory.querySelector('h3')
  const people = selected.resident
  heading.textContent = people ? (s.zh ? '街坊動向' : 'Residents') : s.zh ? '暮燈市集' : 'Lamplight'
  directory.querySelector('#showResidents').textContent = people
    ? s.zh
      ? '查看店家'
      : 'Shops'
    : s.zh
      ? '尋找居民'
      : 'Residents'
  const pins = []
  const cards = []
  if (people) neighbours(g, s, actors, selected, select, cards, pins)
  else
    for (const mark of marketSigns) {
      const { id, host, color } = mark
      const active = host === selected
      cards.push(card(s, mark, active, select))
      const x = mark.x * scale,
        y = mark.z * scale
      const flag = favorGlyph(s, host.id)
      const text = voices[host.id].name[+s.zh]
      const dy = id === 'herb' ? -65 : 65
      g.save()
      g.translate(x, y)
      const edge = active ? gold : '#90adbe'
      line(g, 'M0 0V' + dy, edge, 2)
      g.fillStyle = ink
      g.beginPath()
      g.roundRect(-57, dy - 18, 114, 36, 9)
      g.fill()
      g.strokeStyle = edge
      g.stroke()
      g.font = '750 23px Nunito, "Microsoft JhengHei", sans-serif'
      g.fillStyle = active ? gold : paper
      g.fillText(text, 0, dy + 1)
      if (active) {
        g.shadowColor = gold
        g.shadowBlur = 28
        ring(g, 0, 0, 32, null, gold, 3)
        g.shadowBlur = 0
      }
      ring(g, 0, 0, 26, ink, edge, 2)
      ring(g, 0, 0, 22, color)
      g.save()
      g.scale(2.92, 2.92)
      line(g, signs[id], paper, 1.3)
      g.restore()
      if (flag) {
        ring(g, 22, -17, 12, favorColors[flag], ink, 2)
        g.fillStyle = ink
        g.font = '900 17px Nunito, sans-serif'
        g.fillText(flag, 22, -16)
      }
      g.restore()
      pins.push(
        { site: host, x: 0.5 + x / 600, y: 0.5 + y / 600 },
        { site: host, x: 0.5 + x / 600, y: 0.5 + (y + dy) / 600 },
      )
    }
  const x = (p.x - village.x) * scale,
    y = (p.z - village.z) * scale
  if (!p.court && Math.max(Math.abs(x), Math.abs(y)) < 278) {
    g.save()
    g.translate(x, y)
    g.rotate(p.yaw)
    const arrow = new Path2D('M0 -16L12 12 0 7 -12 12Z')
    g.lineWidth = 5
    g.strokeStyle = ink
    g.stroke(arrow)
    g.fillStyle = '#85ffed'
    g.fill(arrow)
    g.restore()
  }
  g.restore()
  const list = directory.querySelector('div')
  const focused = list.contains(document.activeElement)
  list.replaceChildren(...cards)
  if (focused) list.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  return pins
}
