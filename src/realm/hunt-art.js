// Faceted enamel pins share a bezel, but their silhouettes extend beyond it.
const paints = {
  silver: ['#ffffff', '#b7f6ff', '#587db9', '#ecffff', '#6994b8'],
  gold: ['#fffbd3', '#ffdb78', '#b25f24', '#fff5bb', '#ce8228'],
  sea: ['#c4ffff', '#21f4e9', '#039ac1', '#173892'],
  fire: ['#fff6a1', '#ff942b', '#ed2e34', '#790937'],
  iris: ['#ffedff', '#ef9bff', '#a655ff', '#401298'],
  pine: ['#e8ffae', '#89f7ad', '#0bbaa1', '#055975'],
  ice: ['#fcffff', '#c9faff', '#63c7ff', '#3853bc'],
  amber: ['#fffdd1', '#ffdf48', '#ff9620', '#c03517'],
  crystal: ['#d9ffff', '#41eeff', '#387fff', '#4233a8'],
}
const edge = '#fff7d5'
const pale = '#e6ffff'
const ink = '#061332'
const path = (d, paint, stroke, width = 1) =>
  `<path d="${d}" fill="${paint}"${stroke ? ` stroke="${stroke}" stroke-width="${width}"` : ''}/>`
const rim = (r, paint, stroke, width = 1) =>
  `<circle cx="32" cy="32" r="${r}" fill="${paint}" stroke="${stroke}" stroke-width="${width}"/>`
const pair = (s) => s + `<g transform="translate(64) scale(-1 1)">${s}</g>`
const gleam = (x, y, r, color = edge) =>
  `<g transform="translate(${x} ${y}) scale(${r / 10})">${path('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10', color)}</g>`
const pin = (metal, enamel, jewel) =>
  rim(21.5, ink, metal, 2.6) +
  rim(18.3, enamel, metal, 0.9) +
  path('M24 51Q32 55 40 51L32 61Z', metal) +
  path('M32 52L35 55L32 59L29 55Z', jewel, ink, 0.7)

const mirror =
  pin('@silver', '#0f3e65', '#41f7fb') +
  path('M31 34Q35 44 42 45Q48 46 51 40Q50 52 40 50Q31 48 29 36Z', '@sea', pale, 1.1) +
  path(
    'M3 14Q13 16 22 23Q29 16 24 11Q30 12 32 20Q34 12 40 11Q35 16 42 23Q51 16 61 14Q57 34 43 37L32 44L21 37Q7 34 3 14Z',
    '@sea',
    pale,
    1.6,
  ) +
  pair(
    path('M4 15Q19 24 26 26L18 30L12 29Z', '#99fffa') +
      path('M9 27L22 31L27 38Q16 35 9 27Z M26 31L30 38L32 43L21 36Z', '#1079af') +
      path('M20 24L27 25L26 28L23 28Z', ink) +
      path('M17 24L20 26M22 31L25 33M18 31L20 33', 'none', pale, 1.1),
  ) +
  path('M32 21L37 30L32 39L27 30Z', '@silver', pale) +
  path('M32 24L35 30L32 36L29 30Z', '#018eae') +
  gleam(32, 29, 4, pale) +
  gleam(47, 10, 4, pale)

const ember =
  pin('@gold', '#55152b', '#ff6724') +
  path(
    'M24 52Q9 49 7 38Q18 47 17 38Q1 26 11 13Q10 22 21 20Q19 10 30 4L34 21L43 31Q29 39 39 48L47 52Q37 58 24 52Z',
    '@fire',
    '#ffae46',
    1.35,
  ) +
  path(
    'M33 23L11 8L19 23L7 21L21 32L13 34L28 41L24 47L41 52L36 40L42 35L53 39L60 31L47 23L46 18L37 15L33 6Z',
    '@fire',
    '#ffcc7f',
    1.5,
  ) +
  path(
    'M14 11L27 21L32 20L22 24Z M34 9L37 19L44 21L38 15Z M13 25L24 32L31 27Z M20 35L29 40L31 34Z',
    '@gold',
  ) +
  path('M27 25L44 22L39 30L34 30Z M37 36L44 31L57 34L53 38L43 35Z', '#721032') +
  path('M32 24L42 23L38 27L35 27Z M44 34L48 35L45 39Z M50 35L54 36L52 40Z', edge) +
  path('M50 28L55 30L51 31L49 30Z M33 35L31 44L40 50L36 40Z', '#8a2033') +
  path('M27 18L37 19L40 22L29 21Z M45 25L48 28L44 28Z', '#fffbb8') +
  gleam(52, 12, 5)

const crown =
  pin('@gold', '#330d63', '#f88aff') +
  path('M20 21L17 9L26 15L32 3L38 15L47 9L44 21Z', '@gold', edge, 1.1) +
  path('M32 8L36 16L32 21L28 16Z', '@iris', ink) +
  pair(
    path('M22 25L3 14Q3 24 12 30L5 29Q7 37 16 39L11 41Q17 48 26 44Z', '@iris', '#ffccff', 1.3) +
      path('M7 21L24 32L13 28Z M9 33L24 38L14 37Z M15 42L23 41L20 44Z', '#ffe1ff'),
  ) +
  path('M10 32Q32 7 54 32Q32 58 10 32Z', ink, '@gold', 2) +
  path('M14 32Q32 15 50 32Q32 50 14 32Z', pale) +
  rim(9.6, '@iris', '#502080', 1.2) +
  path('M32 23Q40 32 32 41Q24 32 32 23Z', ink) +
  gleam(28, 28, 5, 'white') +
  gleam(37, 36, 2.5, 'white') +
  gleam(32, 47, 5)

const briar =
  pin('@gold', '#0d463d', '#30fcae') +
  pair(
    path(
      'M29 29Q12 28 9 14L3 7L10 10L14 4L13 15L18 19L19 6L22 15L26 12L22 20L30 25Z',
      '@gold',
      '#ffffbb',
      1.1,
    ) +
      path('M24 29L3 23Q7 35 24 36Z', '@pine', edge, 1.2) +
      path('M8 26L22 31L19 33Z', ink),
  ) +
  path('M32 19L45 28L42 36L38 40L37 47L32 51L27 47L26 40L22 36L19 28Z', '@pine', '#c4ffd5', 1.3) +
  pair(
    path('M20 28L30 33L28 36L24 35Z', ink) +
      path('M22 31L28 34L25 34Z M26 37L30 39L29 46L27 43Z', '#d4ffbe'),
  ) +
  path('M32 21L37 27L32 36L27 27Z', '@gold', edge) +
  path('M32 23L35 27L32 32L29 27Z', '#00887a') +
  path('M28 44H36L32 49Z', ink) +
  gleam(32, 26, 3) +
  gleam(15, 43, 3, '#c2ffd1')

const frost =
  pin('@silver', '#183870', '#81deff') +
  path(
    'M32 13L42 17L55 4L53 24L60 35L51 34L55 44L44 40L41 48L32 54L23 48L20 40L9 44L13 34L4 35L11 24L9 4L22 17Z',
    '@ice',
    pale,
    1.6,
  ) +
  pair(
    path('M12 10L21 20L14 25Z M6 34L21 25L28 39L15 31Z M13 42L23 34L27 39L21 39Z', '#2b5599') +
      path('M14 15L19 20L15 21Z M13 27L21 20L28 29L21 25Z M21 35L29 38L31 46L26 44Z', pale) +
      path('M15 27L28 31L30 37L21 34Z', ink) +
      path('M19 29L26 32L27 34L22 32Z', '#58ffff'),
  ) +
  path('M32 5L39 19L32 33L25 19Z', '@crystal', pale, 1.1) +
  path('M32 6L32 28L27 19Z M29 34H35L38 42H26Z', pale) +
  path('M25 42H39L32 49Z', ink) +
  gleam(35, 16, 6, pale)

const storm =
  pin('@gold', '#45236b', '#ffcf2c') +
  pair(
    path('M32 29L2 6Q4 21 15 26L5 24L19 35L12 33L26 45L31 38Z', '@amber', '#ffebaa', 1.4) +
      path('M5 10L23 23L16 22Z M11 27L27 34L19 29Z M17 35L23 37L27 42Z', edge),
  ) +
  path('M25 33L38 34L34 39L44 37L25 59L29 45L20 47Z', '@amber', edge, 1.2) +
  path('M37 34L29 43L37 41L26 56L41 39L33 40Z', '#fffbbe') +
  path(
    'M20 33L25 25L18 27L25 18L16 17Q29 10 38 15L45 22L50 24L44 33Q43 28 38 31L32 39L23 42L27 34Z',
    '@gold',
    edge,
    1.3,
  ) +
  path('M21 17Q35 10 44 22L39 26L34 25L25 32L30 23L23 23L30 18Z', '#fffcd9') +
  path('M27 21L42 20L38 26L33 26Z M40 29L45 26L46 29Z', ink) +
  path('M31 22L39 21L36 24Z', '#ff8e0d') +
  gleam(48, 43, 5)

const shard =
  pair(
    path('M22 56L8 45L4 25L17 30L26 45Z', '@crystal', pale, 1.2) +
      path('M5 26L16 36L17 31Z M8 44L16 36L21 54Z', '#bdfcff') +
      path('M5 27L8 43L15 36Z', '#59dfff'),
  ) +
  path('M32 3L45 22L40 49L32 59L23 49L19 22Z', '@crystal', pale, 1.7) +
  path('M32 4L28 24L32 57L19 22Z M32 4L44 22L36 24Z', '#a3fbff') +
  path('M32 4L36 24L28 24Z M28 24L32 57L33 25Z', pale) +
  path('M36 24L44 22L40 48L32 57Z', '#2d5ddd') +
  path('M24 49L32 57L40 48L33 43Z', '#73d1ff') +
  gleam(18, 14, 5, pale) +
  gleam(46, 12, 4, pale) +
  gleam(10, 49, 4)

const core =
  rim(22, '#702340', '@gold', 2) +
  rim(18, '@fire', '#ffcc45', 1.4) +
  pair(path('M12 12L27 17L19 20L16 27Z M12 52L17 38L20 44L27 47Z', '@gold', edge)) +
  path('M32 2L40 24L62 32L40 40L32 62L24 40L2 32L24 24Z', '@amber', edge, 1.4) +
  path('M32 3V32L24 24Z M32 32L40 24L60 32Z M32 32L40 40L32 60Z M32 32L24 40L4 32Z', '#fff5ac') +
  rim(12, '@fire', '#ffed9a', 1.5) +
  rim(8, '@amber', '#fff1b5', 1.3) +
  gleam(32, 32, 10, 'white') +
  gleam(50, 15, 5) +
  gleam(14, 44, 4, 'white')

const art = { mirror, ember, crown, briar, frost, storm, shard, core }
let next = 0
export function huntArt(id) {
  if (!Object.hasOwn(art, id)) return ''
  const prefix = 'hunt' + ++next + '-'
  const defs = new Map()
  const body = art[id].replace(/@([a-z]+)/g, (_, key) => {
    if (!defs.has(key)) {
      const colors = paints[key]
      const stops = colors
        .map((fill, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${fill}"/>`)
        .join('')
      defs.set(
        key,
        `<linearGradient id="${prefix + key}" x2="43%" y2="100%">${stops}</linearGradient>`,
      )
    }
    return 'url(#' + prefix + key + ')'
  })
  return `<svg class="hunt-art" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${[...defs.values()].join('')}</defs><g stroke="none" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`
}
