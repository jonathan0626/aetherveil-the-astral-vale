import { starDial } from './star-watch.js'

const ringColors = ['#87e9ff', '#ffd08d', '#d3acff']
const ray =
  'M0 -19C11 -13 20 -22 49 -18Q30 -9 20 9Q13 18 4 15L0 36L-4 15Q-13 18 -20 9Q-30 -9 -49 -18C-20 -22 -11 -13 0 -19Z'

// The lens is a static illustration with three transformable rings.
// A paused player pays no extra WebGL frames while solving the chart.
function lens() {
  let stars = '',
    ticks = '',
    tracks = ''
  for (let i = 0; i < 78; i++) {
    const a = i * 2.39996,
      r = 13 + Math.sqrt(i / 78) * 126
    stars +=
      '<circle cx="' +
      (Math.cos(a) * r).toFixed(1) +
      '" cy="' +
      (Math.sin(a) * r).toFixed(1) +
      '" r="' +
      (i % 9 ? 0.75 : 1.35) +
      '"/>'
  }
  for (let i = 0; i < 64; i++) {
    ticks += '<path transform="rotate(' + i * 5.625 + ')" d="M0-138v' + (i % 8 ? 4 : 11) + '"/>'
  }
  for (const [i, r] of [114, 88, 62].entries())
    tracks += `
    <g stroke="${ringColors[i]}">
      <circle r="${r}" stroke-width="5" opacity=".13"/>
      <circle r="${r}" stroke-opacity=".54"/>
      <circle r="${r - 6}" stroke-dasharray="1 6" opacity=".43"/>
      <g class="turns">
        <path d="M-21 -${r - 2}q21-4 42 0" stroke-width="2"/>
        <path transform="translate(0 -${r})" d="M0-12 3-3 10 0 3 3 0 12-3 3-10 0-3-3Z" fill="currentColor"/>
      </g>
    </g>`
  return `<svg viewBox="-146 -149 292 294" aria-hidden="true" class="skyWheel">
    <defs>
      <radialGradient id="lensTint"><stop stop-color="#2080a3"/><stop offset=".4" stop-color="#14406a"/><stop offset=".86" stop-color="#101d3b"/><stop offset="1" stop-color="#040a14"/></radialGradient>
      <linearGradient id="rayWing" x2=".3" y2="1"><stop stop-color="#fff0bb"/><stop offset=".47" stop-color="#7adef9"/><stop offset="1" stop-color="#228fbb"/></linearGradient>
    </defs>
    <circle r="141" fill="url(#lensTint)" stroke="#ecc987" stroke-width="1.5"/>
    <g fill="#c4faff" opacity=".58">${stars}</g>
    <g stroke="#e8c388" stroke-width="1.3">${ticks}</g>
    <path fill="#ffdf9d" d="M-7-146H7L0-124Z"/>
    <path stroke="#fff4bf" stroke-opacity=".55" stroke-dasharray="2 2.5" d="M0-125V-44"/>
    ${tracks}
    <g stroke="#fff1c0" stroke-width="1">
      <path d="${ray}" fill="url(#rayWing)"/>
      <path d="M-46-18Q-20-18 -9 5Q0-8 9 5Q20-18 46-18M-8-16L0-1L8-16M0 12Q4 30 -3 41" fill="none"/>
    </g>
  </svg>`
}

export function showDial(root, zh, finish) {
  const tr = (en, cn) => (zh ? cn : en)
  const labels = zh ? ['外環', '中環', '內環'] : ['Outer', 'Middle', 'Inner']
  const puzzle = starDial()
  const spins = puzzle.stops.slice()
  root.innerHTML = `<div class="dialFace">${lens()}</div><div class="dialDesk">
    <small>${tr('Moonsail Observatory', '月帆天文台')}</small>
    <h2 id="dialTitle">${tr('A sky to follow', '星海歸途')}</h2>
    <p>${tr('Turn each star to the gold mark at the top.', '轉動三道星環，讓每顆星都對準最上方的金色刻度。')}</p>
    <div class="wheelRows"></div>
    <button class="primary" id="sendSignal" type="button" disabled></button>
    </div>`
  const wheel = root.querySelectorAll('.turns'),
    rows = root.querySelector('.wheelRows')
  const call = root.querySelector('#sendSignal')
  call.onclick = () => {
    if (!root.hidden && puzzle.aligned()) finish(puzzle)
  }
  function refresh(i) {
    const row = rows.children[i]
    const ready = puzzle.stops[i] === 0
    row.classList.toggle('aligned', ready)
    wheel[i].style.transform = 'rotate(' + spins[i] * 45 + 'deg)'
    wheel[i].style.color = ready ? '#fffed3' : ringColors[i]
    row.querySelector('span').textContent =
      labels[i] + '  ' + (ready ? '✓' : puzzle.stops[i] * 45 + '°')
    call.disabled = !puzzle.aligned()
    call.textContent = call.disabled
      ? tr('Aligned', '已對準') + '  ' + puzzle.stops.filter((n) => n === 0).length + ' / 3'
      : tr('Call the family', '喚回星海魟')
  }
  for (let i = 0; i < 3; i++) {
    const row = document.createElement('div')
    row.style.color = ringColors[i]
    row.innerHTML =
      '<button type="button">‹</button><span aria-live="polite"></span><button type="button">›</button>'
    rows.append(row)
    for (const dir of [-1, 1]) {
      const b = dir === 1 ? row.lastChild : row.firstChild
      b.setAttribute(
        'aria-label',
        labels[i] + ' ' + (dir > 0 ? tr('clockwise', '順時針') : tr('counterclockwise', '逆時針')),
      )
      b.onclick = () => {
        if (root.hidden || !puzzle.turn(i, dir)) return
        spins[i] += dir
        refresh(i)
        if (puzzle.aligned()) call.focus()
      }
    }
    refresh(i)
  }
  rows.firstChild.lastChild.focus({ preventScroll: true })
}
