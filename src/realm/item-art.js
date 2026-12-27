// Local paint servers keep the same illustration reusable in the bag,
// the reward panel and the HUD, even when those views coexist.
const paints = {
  gold: ['#fffbd6', '#ffe59a', '#db8a33', '#fff0a9', '#a75621'],
  silver: ['#ffffff', '#9cecff', '#598cc4', '#dfedff', '#5a78af'],
  steel: ['#effcff', '#a8dafa', '#587da7', '#284764'],
  velvet: ['#697cdb', '#2f3b86', '#142053', '#071939'],
  tide: ['#92fffc', '#2aabb8', '#125b7c', '#142751'],
  wood: ['#ffdd8a', '#ce7536', '#9a3f23', '#602627'],
  hides: ['#ffd69b', '#ca8351', '#8e4936', '#562b32'],
  flame: ['#fffdb5', '#ffc43a', '#fc6727', '#c51b39', '#701c43'],
  glass: ['#d8f8ff', '#6983bd', '#2c345a', '#7796c2'],
  sun: ['#fffdea', '#ffed93', '#f7ab2c', '#a64518'],
  berry: ['#ffb397', '#ff5061', '#da113b', '#820f47'],
  amber: ['#fff8a1', '#ffb626', '#f25a13', '#b12519'],
  pink: ['#fffcea', '#ffb8e9', '#eb6ac6', '#792f89'],
  jade: ['#f3ff9f', '#8cdd88', '#2ba780', '#0b555b'],
  iris: ['#fffff0', '#e8c0ff', '#996af8', '#462693'],
  opal: ['#ffffff', '#eaffff', '#8fe2ff', '#7479cc', '#e3b9ff'],
}
function gradient(key, prefix) {
  const stops = paints[key]
  const ramp = stops
    .map((color, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${color}"/>`)
    .join('')
  const id = prefix + key
  if (['sun', 'berry', 'amber', 'pink', 'opal'].includes(key))
    return `<radialGradient id="${id}" cx="38%" cy="32%" r="72%">${ramp}</radialGradient>`
  return `<linearGradient id="${id}" x2="84%" y2="100%">${ramp}</linearGradient>`
}

const path = (d, fill, edge, width = 1) =>
  `<path d="${d}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="${width}"` : ''}/>`
const line = (d, edge, width) => path(d, 'none', edge, width)
const star = (x, y, r, fill = '#fff4be') =>
  `<g transform="translate(${x} ${y}) scale(${r / 10})">${path('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10', fill)}</g>`
const pair = (s) => s + `<g transform="translate(64) scale(-1 1)">${s}</g>`
const ink = '#081730',
  cream = '#fff7cb',
  frost = '#e3fcff'
const gold = '@gold',
  silver = '@silver'

function wand(moon) {
  const metal = moon ? silver : gold
  const staff =
    path('M30 24L28.8 62L32 70L35.2 62L34 24Z', '@velvet', metal, 1.5) +
    line('M31.5 28L30.6 59', moon ? '#6dc3ff' : '#81b1ed', 0.8) +
    path('M27.9 58H36.1L35.5 64L32 69L28.5 64Z M28.5 51H35.5V54H28.5Z M29 37H35V40H29Z', metal) +
    path('M32 60L34 63L32 66L30 63Z', moon ? '#2057ba' : '#8c4320') +
    path('M24 22L32 26L40 22L35 30L36 33L32 36L28 33L29 30Z', metal, ink, 0.7) +
    path('M32 26L34.7 30L32 33L29.3 30Z', moon ? '#17e4ff' : '#06789b', cream, 0.7)
  const orb =
    `<circle cx="32" cy="12" r="12" fill="none" stroke="@gold" stroke-width="2.6"/>
    <circle cx="32" cy="12" r="8" fill="@sun" stroke="#ffe9ac" stroke-width="1.2"/>` +
    pair(path('M31 29Q9 18 19 2Q15 13 29 22L24 14Q26 18 32 20Z', gold, '#ffdfa4', 0.6)) +
    star(32, 12, 8, '#fff') +
    star(37, 4, 3)
  const moonstone =
    path('M33-3C9-1 9 29 33 28Q44 26 47 16Q37 26 27 18Q18 9 33-3Z', silver, frost, 1.2) +
    line('M26 0Q14 14 31 24', '#637ada', 1.8) +
    path('M35-5L45 6L35 21L26 6Z', '#2a6ed4', frost, 1.3) +
    path('M35-5L39 6H26Z M35 20L39 6H45Z', '#8df8ff') +
    path('M35-5L32 6L35 20L39 6Z', '#eaffff') +
    path('M32 6L35 20L26 6Z', '#21c6ec') +
    star(44, 6, 5, frost)
  return (
    `<g transform="rotate(44 32 32)">${staff}${moon ? moonstone : orb}</g>` +
    (moon ? star(54, 36, 4, '#87e9ff') + star(23, 14, 4, frost) : star(27, 9, 4) + star(53, 35, 3))
  )
}

function broom(fire) {
  const handle =
    line('M26 35Q35 24 43 22Q51 20 55 9', gold, 6) +
    line('M26 35Q35 24 43 22Q51 20 55 9', fire ? '#812536' : '#793322', 3.8) +
    line('M26 34Q35 23 43 21Q50 20 55 9', fire ? '#ff8733' : '#edae64', 1.2) +
    path('M50 10L54 5L60 4L59 10L54 14Z', gold, cream, 0.8) +
    path('M54 9L57 6L57 9L55 11Z', fire ? '#dc1d29' : '#007f8c')
  const twigs =
    path('M27 29Q10 30 3 51L10 48L4 58L16 55L13 60Q35 54 36 38Z', '@wood', '#ffcf79', 1.3) +
    path(
      'M29 30Q19 39 9 39L15 34L5 39Q10 28 29 30Z M32 34Q23 46 9 53Q18 36 32 34Z M35 37Q37 47 26 57L29 50L22 55Z',
      gold,
    ) +
    line('M6 47Q16 36 27 32 M14 55Q21 51 31 37', '#ffe8a1', 1) +
    line('M11 46Q18 40 21 39 M18 56Q22 54 24 51 M14 43Q22 42 27 36', '#782c22', 1.4)
  const feathers =
    path(
      'M28 27Q15 23 3 39L11 38L4 49L14 45L2 60L20 53L18 59L30 51L29 58Q44 48 38 34Z',
      '#b91846',
      '#ff9147',
    ) +
    path(
      'M29 29Q17 19 6 33Q14 30 17 32L11 38Q21 37 31 32Z M35 34Q38 44 24 57Q28 47 34 44L27 47Z M38 33Q48 42 34 54Q40 48 36 43Z',
      '@flame',
      '#ffb54e',
      0.8,
    ) +
    path('M29 30Q12 32 8 49L19 43L11 53Q32 47 33 34Z', '@flame', '#ffd579') +
    path('M32 31Q20 35 14 43L21 40L9 54Q26 45 32 31Z', '#fff4a0') +
    line('M34 36Q30 47 25 51 M25 30Q22 27 16 28', '#ffffd1') +
    star(42, 50, 4) +
    star(6, 19, 3, '#ffb869') +
    star(16, 14, 4)
  const binding =
    path('M22 29L29 24L40 35L35 42Z', gold, ink, 1.2) +
    path('M25 27L27 25L39 37L37 39Z', fire ? '#8f1d3c' : '#11536a') +
    path('M27 29L35 28L34 36L27 36Z', fire ? '#ff3c27' : '#1ec2bc', cream, 1.2) +
    path('M28 30L34 29L28 34Z', fire ? '#ffdd4e' : '#a8fffd')
  return handle + (fire ? feathers : twigs) + binding
}

function vest() {
  const flax = '#ffe0a5',
    seam = '#703b33'
  return (
    path('M13 9L23 5H41L51 9Q44 23 53 28L49 44L52 54L35 59L32 55L29 59L12 54L15 44L11 28Q20 23 13 9Z', '@hides', flax, 1.7) +
    path('M23 6L32 23L41 6Z', ink, seam) +
    pair(
      line('M13 28L29 41M16 19L30 31M15 39L27 25M14 30L22 22M24 41L30 35', seam, 1.3) +
        line('M14 27L29 40M17 19L30 30M17 39L28 26', '#e5ac72', 0.9) +
        path('M14 9L23 5L32 22L26 20L19 12L15 14Z', '#fff0c9', '#be825d') +
        line('M13 51L28 55', '#e0a272', 1.5),
    ) +
    path('M29 22L32 24L35 22V54L32 50L29 54Z', seam) +
    line('M28 27L36 31M36 27L28 31M28 34L36 38M36 34L28 38', flax, 1.4) +
    path('M13 40Q32 44 51 40V47Q32 51 13 47Z', '#342133', '#d5a36b', 1.1) +
    path('M26 41H38V50H26Z', ink, gold, 2) +
    line('M32 45H38', flax, 1.6)
  )
}

function armor() {
  const sides =
    path('M24 9L14 8L6 13L2 26L15 30L21 25Z', '@steel', frost) +
    path('M23 11L14 8L6 13L4 19L15 16Z', silver, frost, 0.9) +
    path('M5 21L17 18L14 26L3 24Z', '@tide') +
    path('M10 13L16 9L18 12L15 16Z', gold)
  return (
    pair(sides) +
    path(
      'M21 6Q32 10 43 6L47 12L45 20L50 29L45 43L47 51L32 59L17 51L19 43L14 29L19 20L17 12Z',
      '@tide',
      silver,
      2,
    ) +
    path('M21 7Q32 11 43 7Q41 17 32 20Q23 17 21 7Z', ink, silver, 1.4) +
    pair(
      path('M17 12L32 23V39L15 30L20 19Z', '@steel', frost, 1) +
        path('M15 30L32 38V42L17 36Z M19 42L32 48V53L19 47Z', silver) +
        path('M18 29L29 26L23 32Z', '#245984') +
        line('M16 49L32 56', gold, 2),
    ) +
    path('M32 17L36 25L46 27L36 31L32 41L28 31L18 27L28 25Z', gold, cream, 1) +
    path('M32 22L36 28L32 35L28 28Z', '#18c2c4', '#064d77', 1) +
    path('M32 22L32 29L28 28Z', frost) +
    star(48, 11, 5, '#fff')
  )
}

function cloak() {
  return (
    path('M19 16Q13 18 11 30L4 51Q32 63 60 51L53 30Q52 18 45 16Z', '@velvet', gold, 1.8) +
    pair(
      path('M21 23L10 51L16 52Z M26 28L20 54L27 55Z', '#0a1644') +
        line('M20 21Q16 33 13 41', '#7180c0', 1) +
        star(20, 39, 2.8),
    ) +
    line('M6 47Q32 58 58 47', gold, 1.5) +
    line('M14 44L24 48L40 43L52 46', '#a2c6ed', 0.9) +
    star(24, 48, 2.6) +
    star(40, 43, 2.5) +
    path('M13 17L19 7Q32 1 45 7L51 17Q45 26 32 29Q19 26 13 17Z', '@velvet', gold, 1.7) +
    path('M16 17Q32 1 48 17Q32 27 16 17Z', ink, '#94a9ff', 1.1) +
    path('M15 18Q32 26 49 18Q32 29 15 18Z', '@tide') +
    star(32, 33, 10, gold) +
    star(32, 33, 6, cream)
  )
}

function potion(attack) {
  const shell = attack
    ? 'M25 14V23L10 36L13 52L23 59H41L51 52L54 36L39 23V14Z'
    : 'M25 14V23C1 32 7 60 32 60C57 60 63 32 39 23V14Z'
  const fill = attack
    ? 'M14 37L23 30Q31 34 41 30L50 37L47 50L39 56H25L17 50Z'
    : 'M15 34Q23 30 32 33Q40 37 49 33C57 47 43 57 32 57C20 57 8 46 15 34Z'
  const symbol = attack
    ? 'M33 29L22 44H30L27 54L43 37H34L40 29Z'
    : 'M32 39C26 31 15 40 32 52C49 40 38 31 32 39Z'
  return (
    path(shell, '@glass', frost, 1.6) +
    path(fill, attack ? '@amber' : '@berry', attack ? '#ffdf90' : '#ff9fa1', 1.3) +
    path('M24 5H40L38 15H26Z', '@wood', '#f9c082') +
    `<ellipse cx="32" cy="5" rx="8" ry="2.4" fill="#ffce85"/>` +
    path('M22 13Q32 10 42 13L41 18Q32 20 23 18Z M24 20H40V23Q32 26 24 23Z', gold, '#5f421d', 0.8) +
    path(symbol, cream, attack ? '#db591e' : '#ae113f', 1.2) +
    line('M23 28L18 32 M16 38L17 43 M40 53L44 50', 'white', 2.2) +
    star(49, 27, 5) +
    star(13, 19, 3, frost)
  )
}

function dew() {
  return (
    path('M32 4C30 14 12 28 12 40a20 20 0 1 0 40 0C52 28 34 14 32 4Z', '@pink', frost, 1.6) +
    path('M32 24C15 25 13 49 31 53Q43 54 47 42Q38 50 29 42Q21 33 32 24Z', gold, cream, 1.2) +
    star(37, 33, 9, '#fff') +
    line('M30 17L24 24 M46 48L42 53', '#fff', 2.2) +
    star(14, 20, 5) + star(51, 14, 4, frost)
  )
}

function mint() {
  return (
    line('M41 33C62 17 65 46 42 45', gold, 4) +
    path('M9 27Q9 47 22 51V55H38V51Q51 47 51 27Z', '@tide', gold, 1.8) +
    line('M11 37Q29 44 49 37 M19 49H41', gold, 1.6) +
    '<ellipse cx="30" cy="27" rx="21" ry="6" fill="@jade" stroke="#ffedb4" stroke-width="2"/>' +
    path('M31 28Q25 7 47 5Q48 22 31 28Z M29 27Q12 25 12 12Q29 11 29 27Z', '@jade', '#d0ffba') +
    line('M21 18L31 28L41 13', '#edffca', 1.3) +
    line('M8 55Q32 63 53 55', gold, 2.5) +
    star(30, 40, 7) + star(22, 6, 4) + star(52, 20, 3, frost)
  )
}

function prism() {
  const rune = path('M32 4L41 20L32 44L23 20Z', '@iris', frost, 1.3) +
    path('M32 4L35 20H23Z M35 20L32 44L41 20Z', '#88edff') +
    path('M35 20H29L32 44Z', '#f8e7ff')
  return (
    [0,120,240].map((a) => `<g transform="rotate(${a} 32 34)">${rune}</g>`).join('') +
    '<circle cx="32" cy="34" r="19" fill="none" stroke="@gold" stroke-width="1.7"/>' +
    star(32, 34, 13, gold) + star(32, 34, 9, '#fff') +
    star(12, 17, 5) + star(51, 10, 3, frost) + star(32, 56, 5)
  )
}

function pearl() {
  return (
    '<circle cx="32" cy="28" r="19" fill="@opal" stroke="#f2faff" stroke-width="1.8"/>' +
    path('M32 25C22 14 15 26 32 38C49 26 42 14 32 25Z', '@pink', '#fff', 1.5) +
    pair(
      path('M32 53Q6 51 5 24Q14 38 24 40L18 33Q27 37 32 49Z', '@velvet', gold, 1.7) +
        line('M9 33Q15 44 28 47', silver, 1.6),
    ) +
    path('M32 42L38 51L32 60L26 51Z', gold, cream) +
    path('M32 46L35 51L32 56L29 51Z', '@tide') +
    star(19, 15, 7, '#fff') + star(51, 11, 4) + star(10, 48, 3)
  )
}

function chest() {
  return (
    path('M5 23Q7 12 17 11L46 7Q55 6 59 17L61 47L46 56L7 51Z', '@velvet', gold, 1.8) +
    path('M5 24L43 27Q44 12 53 9L17 11Q7 13 5 24Z', '@tide', gold, 1.5) +
    path('M44 28L59 18L61 47L46 56Z', '#0a1238', gold, 1.5) +
    line('M6 31L45 35L60 26', gold, 3) +
    path(
      'M9 25Q12 13 21 11H27Q18 14 16 25Z M33 26Q35 12 43 8H49Q41 12 40 27Z M9 32L15 33L16 52L10 51Z M35 34H41L42 55H36Z',
      gold,
    ) +
    line('M8 47L46 51L60 43 M47 43L59 36', gold, 1.2) +
    path('M18 30L25 26L33 31L32 41L26 45L19 40Z', gold, ink, 1.2) +
    path('M25 29L30 35L26 42L21 35Z', '#19aca9', cream, 1.2) +
    path('M25 29L26 36L21 35Z', frost) +
    star(43, 27, 6) +
    star(12, 11, 4)
  )
}

const illustrations = {
  oak: wand(false),
  moon: wand(true),
  reed: broom(false),
  phoenix: broom(true),
  vest: vest(),
  aegis: armor(),
  none: cloak(),
  tonic: potion(false),
  elixir: potion(true),
  dew: dew(),
  mint: mint(),
  prism: prism(),
  pearl: pearl(),
  chest: chest(),
}

let sequence = 0
export function itemArt(id) {
  if (!Object.hasOwn(illustrations, id)) return ''
  const prefix = 'loot' + ++sequence + '-'
  const used = new Set()
  const drawing = illustrations[id].replace(/@([a-z]+)/g, (_, key) => {
    used.add(key)
    return 'url(#' + prefix + key + ')'
  })
  const definitions = [...used].map((key) => gradient(key, prefix)).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" class="item-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs>${definitions}</defs><g stroke="none" stroke-linejoin="round" stroke-linecap="round">${drawing}</g></svg>`
}
