// These still lifes only mount when a counter opens. Tiny accents in the
// sign match the physical objects on the shelf and the inventory icons.
export function tradeSeal(id) {
  const path =
    id === 'herb'
      ? 'M9 3h6M10 3v5l-6 9a2.6 2.6 0 0 0 2.3 4h11.4a2.6 2.6 0 0 0 2.3-4l-6-9V3M7 13q3-1 5 0t5 0M11 17h.1'
      : 'm3 9 4-5h10l4 5-9 12L3 9zm0 0h18M9 9l3-5 3 5-3 12-3-12'
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>'
}

function gleam(x, y, s) {
  return `<path fill="#fff1c9" transform="translate(${x} ${y}) scale(${s})" d="M0-8Q.7 0 5 0 .7 0 0 8-.7 0-5 0-.7 0 0-8"/>`
}

function flask(x, y, k, red) {
  const body = red
    ? 'M-8-62V-51C-39-39-30 0 0 0S39-39 8-51V-62Z'
    : 'M-8-62V-50L-25-32-21-10-10 0H10L21-10 25-32 8-50V-62Z'
  const fluid = red
    ? 'M-23-32Q-11-35 0-32T23-32C30 6-30 6-23-32Z'
    : 'M-21-31Q-10-37 0-33T21-31L18-12 9-3H-9L-18-12Z'
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <ellipse cy="1" rx="27" ry="4" fill="#170914" opacity=".85"/>
    <path d="${body}" fill="url(#stall-glass)" stroke="#ffe7cb" stroke-width="1.3"/>
    <path d="${fluid}" fill="url(#stall-${red ? 'berry' : 'cider'})" stroke="#ffd797" stroke-width=".8"/>
    <path d="M-8-62-9-74H9L8-62Z" fill="#b76f42" stroke="#ffcf87"/>
    <ellipse cy="-74" rx="9" ry="2" fill="#ffe0a6"/>
    <path d="M-11-64H11V-59H-11ZM-9-55H9V-53H-9Z" fill="url(#stall-gilt)"/>
    <path d="M-8-54Q-6-47 0-41Q7-47 9-54" fill="none" stroke="#e2b761"/>
    <path d="M0-46 5-40 0-34-5-40Z" fill="#723834" stroke="#f4ca7c"/>
    <path d="M-11-44Q-19-37-19-34M-19-28-18-23M11-8L16-13" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
    <path d="${red ? 'M0-10C-21-24-3-31 0-22C3-31 21-24 0-10Z' : 'M2-28-8-16H-1L-5-8 8-22H1Z'}" fill="#fff8bf"/>
  </g>`
}

function herb(x, y, angle) {
  let leaves = ''
  for (let i = 0; i < 6; i++) {
    const tip = 95 - 14 * i
    leaves += `<path transform="translate(0 ${tip}) scale(${1 - i * 0.1})" d="M0 0Q-16-1-20-19Q-1-16 0 0M0-6Q8-22 19-23Q17-7 0-6" fill="url(#stall-leaf)"/>`
  }
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 106V12" stroke="#a1a569" stroke-width="2"/>${leaves}</g>`
}

function gem(x, y, k, angle) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k})">
    <path fill="url(#stall-azurite)" stroke="#a4f7ff" d="M0-87 19-63 13-9 0 0-15-9-20-61Z"/>
    <path fill="#e5ffff" d="M0-87 7-64-8-57Z"/>
    <path fill="#83dbff" d="M0-87-8-57-20-61Z"/>
    <path fill="#3c70cc" d="M7-64 19-63 13-9 0 0Z"/>
    <path fill="#9ffff4" d="M-20-61-8-57-14-27Z"/>
    <path d="M-20-61-8-57 7-64 19-63M-8-57-3-12 13-9M7-64 0 0" stroke="#e9ffff" stroke-width=".9" opacity=".73" fill="none"/>
  </g>`
}

function sun() {
  return `<g transform="translate(284 94) scale(.74)">
    <path d="M-24 15A29 29 0 0 0 24 15L12 42H-12Z" fill="url(#stall-gilt)"/>
    <circle r="34" stroke="#d79345" stroke-width="2" fill="#11254c"/>
    <ellipse rx="46" ry="13" transform="rotate(-29)" fill="none" stroke="#ffd492"/>
    <ellipse rx="46" ry="13" transform="rotate(29)" fill="none" stroke="#ffd492"/>
    <circle r="22" fill="url(#stall-cider)" stroke="#ffc158" stroke-width="3"/>
    <path d="M0-31 7-8 31 0 7 8 0 31-7 8-31 0-7-8Z" fill="#f8b23e" stroke="#ffdf90"/>
    <path d="M0-31V0L-7-8ZM31 0H0L7-8ZM0 31V0L7 8ZM-31 0H0L-7 8Z" fill="#fff8ab"/>
    <circle r="11" fill="url(#stall-cider)" stroke="#ffeebd"/>
    ${gleam(0, 0, 1.3)}
    <path d="M-24 44H24L18 39H-18Z" fill="url(#stall-gilt)"/>
  </g>`
}

// Painted into the sign only while a shop is open. Shared with the two
// different still lifes so the jeweller and Fennel sit behind the counter.
function merchant(fox) {
  const paw = (x) => `<g transform="translate(${x} 119)">
    <ellipse cy="4" rx="12" ry="3.5" fill="#230f23" opacity=".6"/>
    <path d="M-10 2C-10-11 10-11 10 2Q6 8 0 5Q-7 8-10 2Z" fill="#fff1d1" stroke="#c7906b"/>
    <path d="M-3 0L-3 5M3 0L3 5" fill="none" stroke="#ca9567"/>
  </g>`
  const fur = fox ? '#df732e' : '#dddbef'
  const light = fox ? '#ffca7d' : '#fffbea'
  const shade = fox ? '#833644' : '#9288b1'
  const coat = fox ? '#257566' : '#523673'
  const eyes = fox ? '#45c692' : '#76cbff'
  const side = (sign) => `<g transform="scale(${sign} 1)">
    ${
      fox
        ? `<path d="M12-19Q26-41 40-41Q46-25 35-5" fill="url(#ear)" stroke="${light}"/>
         <path d="M19-16Q27-30 37-35Q37-18 31-12L29-17L26-12Z" fill="#743040"/>
         <path d="M21-15L28-24L28-20L34-26L31-15Z" fill="#ffdab0"/>`
        : `<path d="M8-16C10-46 19-67 27-62C36-58 28-30 21-14Z" fill="url(#ear)" stroke="#fff5de"/>
         <path d="M13-18Q20-60 25-56Q31-51 18-16Z" fill="#da8c98"/>`
    }
    <path d="M2 29L27 23Q48 33 55 69H0Z" fill="${coat}"/>
    <path d="M0 37L26 20L39 36L8 57L-1 44Z" fill="#132738" stroke="#fcce80"/>
    <path d="M3 41Q18 34 26 28M12 49L32 36" fill="none" stroke="#e6b358"/>
  </g>`
  const eye = (x) => `<g transform="translate(${x} 2)">
    <path d="M-8-9Q0-16 7-10" fill="none" stroke="${shade}" stroke-width="2" stroke-linecap="round"/>
    <ellipse ry="9" rx="7.5" fill="#16182b"/>
    <path d="M-6 3Q0 8 6 3Q0 13-6 3" fill="${eyes}"/>
    <circle cx="-2.5" cy="-4" r="2.65" fill="white"/><circle cx="3" cy=".4" r="1" fill="#bcfffc"/>
  </g>`
  return `<g transform="translate(210 ${fox ? 58 : 70}) scale(${fox ? 1.08 : 0.91})">
    <defs>
      <radialGradient id="fur" cx=".42" cy=".22" r=".75"><stop stop-color="${light}"/><stop offset=".66" stop-color="${fur}"/><stop offset="1" stop-color="${shade}"/></radialGradient>
      <linearGradient id="ear" x2="0" y2="1"><stop stop-color="${fox ? '#592738' : '#fffaef'}"/><stop offset=".6" stop-color="${fur}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
    </defs>
    ${side(-1) + side(1)}
    <circle cy="44" r="8" stroke="#ffd878" stroke-width="2" fill="${fox ? '#298374' : '#9142c6'}"/>
    ${gleam(0, 44, 0.78)}
    <path d="M-35 1Q-35-21-10-25L-14-29L-3-27L3-32L4-28L13-30L10-25Q35-21 35 1L41 8L35 9L40 15Q24 32 0 32Q-24 32-40 15L-35 9L-41 8Z" fill="url(#fur)" stroke="${light}" stroke-width="1.1"/>
    <path d="M-38 8Q-30 3-23 9Q-18 15-10 12Q0 5 10 12Q18 15 23 9Q30 3 38 8L34 10L39 14Q27 31 0 31Q-27 31-39 14L-34 10Z" fill="#fff0d1"/>
    ${eye(-15) + eye(15)}
    <path d="M-5 11Q0 9 5 11Q0 19-5 11" fill="${fox ? '#241831' : '#b55b73'}"/>
    <path d="M-7 17Q-4 21 0 15Q4 21 7 17" fill="none" stroke="#813e39" stroke-width="1.2" stroke-linecap="round"/>
    ${
      fox
        ? `<path d="M-23-12Q-48-12-45-25Q-28-27-23-12M-25-14Q-32-38-21-36Q-15-26-25-14" fill="#518956" stroke="#d7ed8b"/>
        <g transform="translate(-24 -18)"><path d="M0-2C-10-16-11-1-4 0C-17 5-5 10 0 4C5 16 12 6 6 2C17-3 6-9 3-3Q4-14-2-10Z" fill="#ffdcb8"/><circle r="3.5" fill="#f29926"/></g>`
        : `<path d="M28 3Q52 23 34 42" fill="none" stroke="#ffbf67" stroke-width="1.65" stroke-dasharray="2 1"/>
        <circle cx="15" cy="2" r="13" fill="#a7fbff" fill-opacity=".12" stroke="#6c3d3b" stroke-width="4"/>
        <circle cx="15" cy="2" r="13" stroke="url(#stall-gilt)" stroke-width="2.8"/>
        <path d="M14 11L22-6L25-4L19 10Z" fill="white" opacity=".47"/>`
    }
  </g><path d="M138 119H278V136H138Z" fill="url(#stall-shade)"/>
  <path d="M139 119H278" stroke="#ffc68d" opacity=".6"/>
  ${paw(186) + paw(234)}`
}

export function storefront(id) {
  const herbShop = id === 'herb'
  const stuff = herbShop
    ? herb(115, 17, -12) +
      herb(291, 22, 23) +
      merchant(true) +
      flask(124, 122, 1.19, true) +
      flask(161, 133, 0.69, false) +
      flask(278, 122, 1.05, false) +
      flask(311, 132, 0.68, true)
    : merchant(false) +
      gem(326, 126, 0.53, 24) +
      sun() +
      gem(117, 122, 0.78, -20) +
      gem(141, 126, 1.14, 5) +
      gem(157, 130, 0.64, 20)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 370 144" preserveAspectRatio="xMaxYMid meet" fill="none" stroke="none" focusable="false">
    <defs>
      <linearGradient id="stall-gilt"><stop stop-color="#8f4a28"/><stop offset=".35" stop-color="#fff6a1"/><stop offset="1" stop-color="#bc6a32"/></linearGradient>
      <linearGradient id="stall-glass"><stop stop-color="#72b1b4"/><stop offset=".23" stop-color="#c7faff"/><stop offset=".3" stop-color="#52627d"/><stop offset=".83" stop-color="#28314a"/><stop offset="1" stop-color="#add4dc"/></linearGradient>
      <linearGradient id="stall-leaf" x2="1" y2="1"><stop stop-color="#89c396"/><stop offset="1" stop-color="#153f47"/></linearGradient>
      <radialGradient id="stall-berry" cy=".24"><stop stop-color="#ffa9ac"/><stop offset=".5" stop-color="#fc355b"/><stop offset="1" stop-color="#900c43"/></radialGradient>
      <radialGradient id="stall-cider" cy=".25"><stop stop-color="#fff395"/><stop offset=".57" stop-color="#ffac38"/><stop offset="1" stop-color="#c34424"/></radialGradient>
      <linearGradient id="stall-azurite" x2="0" y2="1"><stop stop-color="#effffe"/><stop offset=".5" stop-color="#36dae9"/><stop offset="1" stop-color="#2746ad"/></linearGradient>
      <radialGradient id="stall-light"><stop stop-color="${herbShop ? '#ffb953' : '#5afdf8'}"/><stop offset="1" stop-color="${herbShop ? '#91412a' : '#173286'}" stop-opacity="0"/></radialGradient>
      <linearGradient id="stall-shade" x2="0" y2="1"><stop stop-color="#6b4145"/><stop offset="1" stop-color="#25142a"/></linearGradient>
    </defs>
    <g stroke="none">
      <ellipse cx="223" cy="91" rx="178" ry="137" fill="url(#stall-light)" opacity=".66"/>
      <path d="M96 124V17H149V124M297 124V13H350V124M161 114V56Q165 10 225-7Q283 11 284 56V114" fill="none" stroke="#eec882" stroke-width="3" opacity=".33"/>
      <path d="M171 110V56Q175 18 225 2Q272 19 274 56V113M222 4V126M117 0V105M317 0V105M95 69H350" fill="none" stroke="#ecc08b" opacity=".29"/>
      <path d="M56 120H375V144H56Z" fill="url(#stall-shade)"/>
      <path d="M57 120H375M93 139H375" stroke="#ffc68d" opacity=".49"/>
      ${stuff}
      ${gleam(144, 30, 1) + gleam(276, 36, 0.9) + gleam(314, 84, 0.68) + gleam(86, 85, 1.2) + gleam(107, 64, 0.51)}
    </g>
  </svg>`
}
