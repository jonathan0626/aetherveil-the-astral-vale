// Silhouettes share a horizon, so each keeper's little woodcut can also
// appear behind their name in a conversation. No external images or fonts.
const brass = '#ffdc93'
const scenes = {
  marlow: '<path d="M51 71l30-8-12-39-5-10 9 1q22 15 42 0l9-1-5 10-12 39 23 8ZM78 25l11 33h10l11-33q-16 6-32 0Z" fill-rule="evenodd"/><path d="M85 24l6 35m3-35v35m9-35-6 35M68 15q24 18 51 0" stroke="currentColor" fill="none"/>',
  fia: '<path fill-rule="evenodd" d="M42 70h16V22l6-18 6 18v2Q94-4 118 24v-2l6-18 6 18v48h17ZM70 69h48V33Q94-1 70 33Z"/><path fill="currentColor" d="M99 25a13 13 0 1 0 8 18 12 12 0 0 1-8-18ZM63 23h2v11h-2zm60 0h2v11h-2z"/>',
  ori: '<path d="m42 70 16-13 17-1v-5h38v5l14 1 19 13ZM94 47Q85 41 73 40L53 34l15 1q-16-4-23-16l16 6Q47 16 47 7q18 15 28 13l17 9 2-11 3-2 5 3-5 1 1 9 17-9q11 2 28-13 0 9-15 18l17-6q-10 13-23 16l15-1-21 6q-14 1-22 7Z"/><path fill="none" stroke="currentColor" d="M68 24q19 5 26 16 8-11 26-16M77 51h34"/>',
  fern: '<path d="M46 70V45h97v25ZM53 44a42 31 0 0 1 84 0Zm37-33 5-11 5 11Z"/><path stroke="currentColor" d="M51 42h87m-77 0q3-28 34-30 30 2 34 30m-55 0 20-30 21 30m-20 0V12M60 49v8m8-8v10m54-10v10m8-10v8" fill="none"/>',
  tavi: '<path d="m34 71 31-22v-6h58v6l29 22Z"/><circle cx="94" cy="35" r="27"/><circle cx="94" cy="35" r="21" fill="none" stroke="currentColor"/><path d="m94 15 5 14 16 6-16 5-5 16-5-16-15-5 15-6Z" fill="currentColor"/>',
  nori: '<path d="M46 70v-8h10V39H37Q81 32 93 7l2-7 2 7q11 25 55 32h-19v23h11v8ZM62 61h12V40H62Zm18 0h30V40H80Zm36 0h12V40h-12Z" fill-rule="evenodd"/><path fill="none" stroke="currentColor" d="M54 37h82M68 29q19-8 27-18 9 11 27 18"/><path fill="currentColor" d="m48 40 3 7-3 6-3-6zm93 0 3 7-3 6-3-6z"/>',
  brine: '<path d="M11 69q22-15 43-6t42-1l-4-14Q79 46 73 37T53 20q31-2 43 18 13-30 45-29-13 8-18 21t-21 17q-3 7 4 14 23-7 37 1t30 8Z"/><path fill="none" stroke="currentColor" d="M69 28q17 4 26 16 9-18 26-24M68 65h31m5 0h23"/>',
  rivet: '<path d="M19 71V25h63v8H19m156 38V25h-64v8h64M25 33h7v37h-7zm34 0h7v37h-7zm68 0h7v37h-7zm34 0h7v37h-7z"/><circle cx="96" cy="40" r="29" fill="none" stroke="#0b2033" stroke-width="8"/><path d="M68 40h56M96 12v56M77 21l38 38m0-38L77 59" stroke="#10203a" stroke-width="3"/><circle cx="96" cy="40" r="26" fill="none" stroke="currentColor"/><circle cx="96" cy="40" r="4" fill="currentColor"/>',
}

export function woodcut(id) {
  return scenes[id] ? `<g transform="translate(301 32) scale(.92)" color="${brass}">${scenes[id]}</g>` : ''
}

export const tint = k => '#' + k.hue.toString(16).padStart(6, '0')
const path = k => k.lines.map(line => 'M' + line.join(' ')).join('')
const star = 'M0 -5Q.45 -.45 4 0Q.45 .45 0 5Q-.45 .45 -4 0Q-.45 -.45 0 -5Z'

export function badge(k) {
  return `<svg viewBox="0 0 100 64" aria-hidden="true"><path d="${path(k)}" stroke="currentColor"
    fill="none" stroke-width="3" stroke-linejoin="round"/>${k.lights.map(([x,y]) =>
      `<circle cx="${x}" cy="${y}" r="4" fill="currentColor"/>`).join('')}</svg>`
}

const sky = Array.from({ length: 79 }, (_, i) =>
  `<circle cx="${(i*173+5)%342}" cy="${(i*131+7)%192}" r="${i%9 ? 0.55 : 1.3}"/>`).join('')
const graduations = Array.from({ length: 60 }, (_, i) =>
  `<path transform="rotate(${6*i})" d="M0 -82v${i%5 ? 2 : 5}"/>`).join('')

export function plate(k, on) {
  const lights = k.lights.map(([x,y], i) => on[i]
    ? `<g transform="translate(${x} ${y})"><circle r="9" fill="url(#atlasSpark)"/>
      <path d="${star}" fill="#fffae9"/></g>`
    : `<circle cx="${x}" cy="${y}" r="1.7" stroke="currentColor" stroke-width=".68" fill="#0e263c"/>`).join('')
  return `<svg viewBox="0 0 342 222" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id="atlasSpark"><stop stop-color="white"/><stop offset=".2" stop-color="currentColor" stop-opacity=".8"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
      <radialGradient id="atlasFog"><stop stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="171" cy="167" rx="216" ry="140" fill="url(#atlasFog)"/>
    <g fill="#fbefd5" opacity=".78">${sky}</g>
    <g fill="none" stroke="currentColor" stroke-width=".6" transform="translate(171 96)">
      <g opacity=".4"><circle r="84"/><circle r="77" stroke-dasharray=".7 3"/>${graduations}</g>
      <g opacity=".22"><ellipse rx="122" ry="42" transform="rotate(-21)"/>
      <path d="M-171 13Q0-135 171 13M-171 66Q0-180 171 66"/></g>
      <g fill="#fff1c8" stroke="none"><path transform="translate(0 -84)" d="${star}"/>
        <path transform="translate(84 0)" d="${star}"/><path transform="translate(-84 0)" d="${star}"/></g>
    </g>
    <g transform="translate(88 40) scale(1.66)">
      <path d="${path(k)}" stroke="currentColor" opacity=".83" stroke-linejoin="round" stroke-width=".59" fill="none"/>
      ${lights}
    </g>
    <path fill="#18334a" opacity=".62" d="M0 138l45-24 32 24 16-8 27 24 47 15 49-30 19 6 45-35 24 20 38-9V222H0Z"/>
    <path fill="#122c40" d="m0 125 68 35 15-7 36 22 106 4 38-30 23 8 56-36v101H0Z"/>
    <g color="#ffdf95" fill="#0b2033" transform="translate(89 130) scale(.86)">${scenes[k.id]}</g>
    <path fill="#0a1b2d" d="m0 147 47 8 31 23 28-2 27 11h79l43-15 9 3 46-24 32-9v80H0Z"/>
    <path stroke="currentColor" stroke-opacity=".38" stroke-width=".6" fill="none" d="M121 194h95m-85 4h26m46-1h36m-78 5h38m-26 5h12"/>
  </svg>`
}
