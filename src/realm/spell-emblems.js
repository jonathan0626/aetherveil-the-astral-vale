// Hand-drawn miniatures in a 180 × 158 illuminator's frame. All path coordinates
// are local to the centre, so rim ornament and inset artwork can move separately.
const repeat = (n, step, draw) =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * step})">${draw}</g>`).join('')

const star = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="#fff9de" stroke="none"
     d="M0 -1 Q.08 -.11 .79 0 Q.08 .11 0 1 Q-.08 .11 -.79 0 Q-.08 -.11 0 -1"/>`

const gem = `
  <path d="M0 -33 16 0 0 33 -16 0Z" fill="url(#@light)" stroke="white" stroke-width="1.2"/>
  <path d="M0 -33 2 -1 -16 0Z M2 -1 16 0 0 33Z" fill="white" stroke="none" opacity=".56"/>
  <path d="M2 -1 0 33 -16 0Z" fill="url(#@dark)" stroke="none"/>
  <path d="M0 -33 2 -1 0 33 M-16 0 2 -1 16 0" stroke="white" opacity=".66"/>
`

const ward = `
  <path d="M0 -47 Q13 -35 37 -32 C36 4 33 28 0 48 -33 28 -36 4 -37 -32 Q-13 -35 0 -47Z"
    fill="url(#@rim)" stroke="#fff2c8" stroke-width="1.2"/>
  <path d="M0 -40 Q12 -30 31 -27 C30 4 27 23 0 41 -27 23 -30 4 -31 -27 Q-12 -30 0 -40Z"
    fill="url(#@dark)" stroke="#685744"/>
  <path d="M0 -35 Q11 -26 26 -24 C25 3 22 20 0 35 -22 20 -25 3 -26 -24 Q-11 -26 0 -35Z"
    fill="url(#@light)" fill-opacity=".32" stroke="currentColor"/>
  <path d="M0 -39V40 Q-27 23 -30 -27 Q-12 -30 0 -39Z" fill="#fff" opacity=".15" stroke="none"/>
  <path d="M-25 -24 -14 -13M25 -24 14 -13 M-19 13 -10 9M19 13 10 9" stroke="#fff6c9"/>
  ${star(-35, -29, 7)}${star(27, 14, 5)}`

const petals = repeat(
  6,
  60,
  `
  <path d="M0 3 Q-20 -26 0 -41 Q20 -26 0 3Z" fill="url(#@light)" stroke="#ffede8"/>
  <path d="M0 3 Q-17 -28 0 -41 Q-7 -22 0 3Z" fill="white" opacity=".4" stroke="none"/>
  <path d="M0 -41Q7 -22 0 -5" stroke="#fff4f4" stroke-width=".75"/>
`,
)

const art = {
  blink: `
    <g transform="rotate(-34)">
      <path d="M-66 7 Q-21 -24 25 -4 Q-19 -13 -48 9 Q-11 -8 22 -2 Q-22 -2 -58 28 Q-41 10 -38 3Z"
        fill="url(#@light)" stroke="none"/>
      <path d="M-58 0 Q-28 -23 21 -10M-42 25 Q-18 6 10 4" stroke-width="1.5"/>
      <ellipse cx="24" rx="19" ry="45" stroke="url(#@rim)" stroke-width="2.1"/>
      <path d="M22 -48 Q37 -39 36 -12M22 48Q5 39 4 7" stroke="#ffecbc" stroke-width="1.25"/>
      <path d="M-65 15 Q-14 -19 50 1 Q-9 -8 -65 15Z" fill="white" stroke="#fff"/>
      <path d="M-69 14 Q-43 -6 -12 -7" stroke="#fff" stroke-width="1.2"/>
      <g transform="translate(23 0) rotate(30) scale(.87)">
        <path d="M0 -38 9 -10 33 0 9 10 0 38 -9 10 -33 0 -9 -10Z"
          stroke="#ffefc3" fill="url(#@light)"/>
        ${star(0, 0, 29)}
      </g>
    </g>
    ${star(-30, -16, 9)}${star(-42, -6, 4)}${star(23, 29, 6)}`,
  bloom: `
    <g fill="#6bcbba" stroke="#a2e6c4">
      ${repeat(3, 120, '<path d="M0 4 C-31 -10 -9 -24 -24 -46 Q-4 -36 0 -4 M0 -8Q-18 -22 -24 -46"/>')}
    </g>
    <g transform="rotate(15)">${petals}</g>
    <g transform="rotate(45) scale(.65)">${petals}</g>
    <circle r="13" fill="#f28a75" stroke="#ffd28d"/>
    ${repeat(6, 60, '<circle cx="9" cy="0" r="1.65" fill="#fff8c7" stroke="none"/>')}
    ${star(0, 0, 11)}${star(34, -26, 6)}${star(-32, 29, 8)}`,
  nova: `
    <path d="M-27 -31Q0 -42 27 -31L0 33Z" fill="url(#@dark)" opacity=".8" stroke="none"/>
    <path d="M0 -48 23 0 0 48 -23 0Z" stroke="url(#@rim)" stroke-width="2.1"/>
    ${gem}
    ${repeat(
      2,
      180,
      `
      <path d="M-27 -13Q-35 0 -27 13 M-35 -22Q-50 0 -35 22 M-42 -30Q-65 0 -42 30"
        stroke="url(#@light)" stroke-width="2.6"/>
      <path d="M-33 -31 -38 -37 -34 -39 -31 -32" stroke="#fff6c2" fill="#ffd480"/>
      ${star(-51, 0, 7)}
    `,
    )}
    ${star(0, -3, 14)}`,
  frost: `
    <g transform="rotate(15)">
      ${repeat(
        6,
        60,
        `
        <path d="M0 -51 6 -34 0 -8 -6 -34Z" fill="url(#@light)" stroke="#e8fbff"/>
        <path d="M0 -49V-9 M-11 -32 -7 -23 0 -18 7 -23 11 -32 M-7 -18 0 -13 7 -18"
          stroke="#e4fdff" stroke-width="1.65"/>
        ${star(0, -49, 5)}
      `,
      )}
      <path d="M0 -18 16 -9V9L0 18 -16 9V-9Z" stroke="#b3f1ff" fill="url(#@dark)"/>
      ${repeat(6, 60, '<path d="M-5 -9 0 -18 5 -9 0 0Z" fill="url(#@light)" stroke="#fff"/>')}
    </g>
    ${star(0, 0, 12)}`,
  arc: `
    <path d="M-48 -14 -34 -21 -31 -34 -19 -30 -13 -37M-23 -11 -37 4 -34 11 -48 23
      M23 -21 33 -29 40 -28 43 -38M11 31 26 18 39 25 44 9 53 4"
      stroke="currentColor" stroke-width="1.55"/>
    <path d="M23 -50 -31 8 -5 6 -24 51 34 -11 7 -7Z"
      fill="url(#@light)" stroke="#fff3ff" stroke-width="1.8"/>
    <path d="M23 -50 -6 -5 -31 8Z M34 -11 -24 51 9 0Z" fill="#fff5ea" stroke="none"/>
    <path d="M-30 8 9 0 34 -11M-23 48 9 0 -5 6" stroke="#fff7fc"/>
    ${star(22, -48, 8)}${star(-34, -21, 8)}${star(39, 25, 6)}${star(-39, 29, 6)}`,
  pulse: `
    ${repeat(8, 45, '<path d="M-5 -30 0 -52 5 -30 0 -18Z" stroke="#ffe295" fill="url(#@light)"/>')}
    <circle r="23" fill="url(#@light)"/>${star(0, 0, 20)}
  `,
  moonwake: `
    <path d="M12 -44 A31 31 0 1 0 36 2 A29 29 0 0 1 12 -44Z" fill="url(#@light)"/>
    <path d="M-45 26Q-19 6 0 24T45 20M-41 37Q-16 17 1 34T42 31" stroke="#f5edff" stroke-width="4"/>
    ${star(14, -11, 12)}
  `,
  ward: `
    ${ward}
    <path d="M0 -27 6 -7 21 0 6 5 0 26 -6 5 -21 0 -6 -7Z"
      fill="url(#@light)" stroke="#fff3d2" stroke-width="2"/>
    ${star(0, 0, 17)}`,
  brand: `
    <g transform="rotate(-19)">
      <path d="M5 -43 C-60 -35 -51 54 7 41 Q36 37 41 8 C2 32 -23 -11 5 -43Z" fill="url(#@light)" stroke="#fff7dc" stroke-width="1.5"/>
      <path d="M2 -40 C-56 -29 -45 49 9 38 Q26 34 36 20 Q-11 52 -30 -4 Q-31 -22 2 -40Z" fill="url(#@dark)" stroke="none"/>
      <path d="M-12 -32 Q-39 -10 -20 16 Q1 43 30 24" stroke="#fbf3de" stroke-width="1.2"/>
    </g>
    <g transform="translate(13 -9) scale(.74)">${gem}</g>
    <path d="M-9 -9H35 M-5 -25 5 -16 M20 -2 30 7 M30 -25 20 -16 M5 -2 -5 7" stroke="#f9edce"/>
    ${star(13, -9, 15)}${star(-29, 20, 7)}${star(-18, 32, 4)}`,
  eclipse: `
    ${repeat(18, 20, '<path d="M0 -30 -4 -37 1 -48 3 -34Z" stroke="none" fill="url(#@light)"/>')}
    <circle r="31" fill="#191533" stroke="url(#@rim)" stroke-width="2.75"/>
    <circle r="25" fill="url(#@dark)" stroke="none" opacity=".35"/>
    <g transform="rotate(-31)">
      <path d="M-31 -9 C-64 -4 -67 8 -31 10 S73 9 31 -7 M30 -5 C59 5 -16 15 -40 6"
        stroke="#ffeab7" stroke-width="1.9"/>
      <path d="M-62 6 Q-4 13 59 2 Q3 18 -62 6Z" fill="url(#@light)" stroke="none"/>
    </g>
    ${star(22, -22, 13)}${star(-30, 8, 6)}`,
  veil: `
    ${ward}
    <path d="M4 -24 A21 21 0 1 0 19 4 A18 18 0 0 1 4 -24Z" stroke="#fff2c7" fill="url(#@light)"/>
    ${star(9, -9, 9)}
    <path d="M-50 -12 Q-22 26 47 5 Q18 32 -24 14 Q-31 11 -50 -12Z" fill="url(#@light)" stroke="none"/>
    <path d="M-48 -5 Q-17 42 49 0" stroke="#fff4d9"/>
  `,
}

// A cobalt base and warm gold edge keep moon, oak and field schools related.
const inks = {
  blink: ['#96dcff', '#297ce2', '#25216e'],
  bloom: ['#ffb7d1', '#f25d9b', '#751c59'],
  nova: ['#a2fff2', '#12bdc7', '#154487'],
  frost: ['#bcf4ff', '#4ac2ff', '#2149a7'],
  arc: ['#ddbeff', '#b367f6', '#5231ba'],
  pulse: ['#ffec98', '#f48534', '#952c29'],
  moonwake: ['#f7efff', '#9076ff', '#233799'],
  ward: ['#8af3ce', '#25c7a5', '#005461'],
  brand: ['#adf5ff', '#4abfff', '#3342bb'],
  eclipse: ['#e6b8ff', '#ca70ff', '#4924ab'],
  veil: ['#d3c7ff', '#887aff', '#363392'],
}

const wheel = `
  <circle r="57" opacity=".42"/>
  <circle r="61" stroke-dasharray="48 16" stroke-width=".85"/>
  <circle r="64" opacity=".65" stroke-dasharray=".4 4.07" stroke-width="1.35"/>
  ${repeat(4, 90, '<path d="M-4 -61 0 -69 4 -61 0 -54Z" stroke="#edd2a0" fill="#223457"/>')}
`

export const haze = (kind) => inks[kind][1] + '29'

export function emblem(kind) {
  const [ink, mid, deep] = inks[kind]
  // Templates contain only local constants. Each live spell owns its own gradients.
  return `
    <svg class="spell-emblem" viewBox="-90 -79 180 158" aria-hidden="true" style="color:${ink}">
      <defs>
        <radialGradient id="@aura">
          <stop stop-color="${mid}" stop-opacity=".58"/>
          <stop offset=".75" stop-color="${mid}" stop-opacity=".1"/>
          <stop offset="1" stop-color="${mid}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="@light" x1="0" y1="0" x2=".4" y2="1">
          <stop stop-color="#fff"/>
          <stop offset=".26" stop-color="${ink}"/>
          <stop offset=".58" stop-color="${mid}"/>
          <stop offset="1" stop-color="${deep}"/>
        </linearGradient>
        <linearGradient id="@dark" x1="0" y1=".8" x2=".8" y2="0">
          <stop stop-color="${deep}"/>
          <stop offset=".57" stop-color="${mid}"/>
          <stop offset="1" stop-color="${ink}"/>
        </linearGradient>
        <linearGradient id="@rim" x1="0" y1="0" x2=".3" y2="1">
          <stop stop-color="#ffd481"/>
          <stop offset=".25" stop-color="#ffffec"/>
          <stop offset=".71" stop-color="#af712c"/>
          <stop offset="1" stop-color="#ffde9b"/>
        </linearGradient>
      </defs>
      <circle r="79" stroke="none" fill="url(#@aura)"/>
      <g class="spell-wheel" stroke="url(#@rim)" stroke-width=".85">${wheel}</g>
      <g class="spell-gem" stroke-width="1.15">${art[kind]}</g>
      <g class="spell-glint">
        ${star(-56, -38, 4)}${star(47, -44, 6)}${star(-64, 24, 5)}${star(53, 38, 4)}
      </g>
    </svg>
  `.replaceAll('@', 'sigil-' + kind + '-')
}
