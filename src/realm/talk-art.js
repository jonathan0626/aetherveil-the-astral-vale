import { woodcut } from './star-plates.js'

// Tiny woodcuts live inside the dialogue header. All paths are local,
// and the scene is built only when someone starts a new conversation.
const paths = {
  stars: 'M12 1L14 9 22 12 14 14 12 22 10 14 2 12 10 9ZM5 2V7M2.5 4.5H7.5M19 17V22M16.5 19.5H21.5',
  name: 'M5 18C3 13 9 4 21 2C18 12 14 18 5 18ZM3 22L15 9M12 14L16 14M9 14V10',
  back: 'M10 5 3 12l7 7M3 12h11q6 0 6 6',
  shop: 'M3 10l2-6h14l2 6q-2 5-6 1-3 4-6 0-4 4-6-1ZM5 13v7h14v-7m-9 7v-5h4v5',
  ask: 'M5 16Q2 14 2 10.5a9.9 7.5 0 1 1 10 7.5H9l-5 3ZM8 9h8m-8 4h5',
  favor: 'M6 4h12v16l-6-4-6 4ZM3 4h18M12 6l1.2 3L16 10l-2.8 1L12 14l-1.2-3L8 10l2.8-1Z',
  take: 'M3 10h18v4H3Zm2 4v7h14v-7m-7-4v11m0-11C-2 7 9-3 12 10c3-13 14-3 0 0Z',
  deliver: 'M2 6h20v13H2ZM2 6l10 8L22 6M3 18l6-6m12 6-6-6',
  orchard: 'M12 8Q2 3 4 14q3 10 8 6 6 4 8-6 2-11-8-6Zm0 0-2-6m2 5q0-5 7-5-2 5-7 5ZM8 11q-2 2 0 5',
  fen: 'M2 18q5 2 10 0t10 0M4 14q5 2 10 0t6 0M8 11l1-5m4 6-1-7m0 3q-1-6 7-5-1 5-7 5',
}
export function replyIcon(kind) {
  return (
    '<svg class="replyIcon" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    (paths[kind] || paths.ask) +
    '"/></svg>'
  )
}

const fruitTree =
  '<path d="M1 0l-1-12-6-7 5 3 1-7 2 7 7-5-7 10 2 11"/><path d="M-8-13C-22-10-25-22-17-26Q-20-36-10-35Q-5-46 4-38Q14-39 14-30Q25-27 18-17Q15-9 8-13L2-17-1-15Z"/><path class="window" d="M-10-24h1v1h-1zm19 3h1v1H9zm-7-8h1v1H2z"/>'
const fir = '<path d="M0 0v-7l-10 2 6-9-4 1 6-10h-3L0-37l5 14H3l5 11-4-1 6 9-9-3v7Z"/>'
const house =
  '<path d="M-13 0v-17l-3 1L0-32l8 7v-6h3v9l6 6-4-1V0Z"/><path class="window" d="M-7-14h2v4h-2zm12 0h2v4H5zM0-22v3"/>'
const turret =
  '<path d="M-7 0v-31l-3-3 4-1 6-21 6 21 4 1-3 3V0Z"/><path class="window" d="M-3-25v6m6-6v6"/>'
const willow =
  '<path d="M-5 0Q6-9 1-31L-10-25-13-12-17-26-23-16-21-34Q-8-53 14-39Q31-37 24-14L19-29 16-17 9-32 6-30Q8-9 3 0Z"/>'
const sails =
  '<path d="M-8 0l3-32L0-40 5-32 8 0ZM-4-26l-21-8 1-6 25 14 23 8v6L1-25 12-46h5L1-25-7-4l-6-2Z"/>'
function place(art, x, y, k = 1) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + art + '</g>'
}
function skyline(id) {
  const stop = woodcut(id)
  if (stop) return stop
  if (id === 'iri' || id === 'kestrel')
    return (
      place(sails, 306, 105, 0.8) + place(turret, 361, 100, 1.23) +
      place(turret, 345, 104, 0.75) + place(turret, 377, 102, 0.76) +
      '<path d="M391 98Q430 88 425 55T454 24Q425 28 427 55T391 100Z"/>' +
      '<path class="window" d="M456 14l10 10-20 11 1-17Z M427 48l5-6-1 10-10-5Z M426 66l7-5-2 10-10-4Z"/>'
    )
  if (id === 'niva')
    return (
      '<path d="M285 102l29-26 16 5 24-39 11 15 8-6 31 42 20-24 45 32Z"/>' +
      '<path class="window" d="M342 65l12-21 10 15-7-4-2 6-5-4Z"/>' +
      '<path d="M359 33q11-1 19 5 4-8 18-12-12 7-16 18-7-8-21-11Z"/>' +
      place(fir, 325, 101, 0.9) + place(fir, 406, 102, 1.18) + place(fir, 437, 101, 0.83)
    )
  if (id === 'sorrel' || id === 'pavo')
    return (
      place(willow, 345, 103, 1.42) + place(fruitTree, 420, 108, 1.2) +
      '<path d="M351 57q26 33 70 10l-2 3q-40 23-68-11Z"/>' +
      '<path class="window" d="M366 71l3 6-3 5-3-5ZM380 74l4 7-4 7-4-7ZM396 74l3 5-3 7-3-7Z"/>'
    )
  if (id === 'flint')
    return (
      '<path d="M300 106l42-27V62h15v12l12-4 3-30h13l2 34 18 5V58h9v24l22 12v14Z"/>' +
      '<path class="window" d="M356 99V86q8-18 16 0v13ZM378 99V86q8-18 16 0v13ZM370 42h17v3h-17ZM379 28l2 5-2 3-2-3ZM389 18l2 4-2 5-2-5Z"/>'
    )
  if (id === 'luma')
    return (
      place(turret, 433, 99, 0.92) +
      place(fir, 307, 108, 0.86) +
      '<path d="M308 103V78H322V70H330A32 32 0 0 1 394 70H406V78H419V105Z"/>' +
      '<path d="M359 43L391 23L398 30L364 54Z"/>' +
      '<path class="window" fill="none" d="M337 73H389M320 85v8M329 85v8M339 85v8M387 85v8M398 85v8M408 85v8M358 58v7M365 58v7"/>' +
      '<path fill="none" stroke="#9bcfea" opacity=".65" d="M330 69H395M361 40Q380 51 380 68M361 40Q344 51 344 68"/>' +
      place(fir, 459, 97, 1.2)
    )
  if (id === 'bram')
    return (
      place(fruitTree, 304, 101, 0.8) +
      place(sails, 343, 96, 1.33) +
      place(house, 369, 96, 0.79) +
      place(fruitTree, 402, 97, 0.86) +
      place(fruitTree, 454, 104, 1.29) +
      place(fruitTree, 495, 91, 1.01)
    )
  if (id === 'reed')
    return (
      place(willow, 330, 101, 1.57) +
      place(willow, 306, 102, 1.05) +
      place(house, 421, 100, 0.89) +
      place(willow, 478, 97, 1.28)
    )
  if (id === 'lark')
    return (
      place(fir, 317, 103, 1.4) +
      place(house, 387, 102, 1.66) +
      place(turret, 405, 102, 1.2) +
      place(fir, 461, 99, 1.3)
    )
  if (['guide', 'archivist', 'healer', 'orrery', 'bed'].includes(id))
    return [
      [321, 0.7],
      [337, 0.97],
      [350, 1.4],
      [363, 0.85],
      [377, 1.15],
      [388, 0.76],
      [402, 0.52],
      [456, 0.93],
    ]
      .map(([x, k]) => place(turret, x, 99, k))
      .join('')
  return [297, 318, 348, 365, 385, 419, 438, 478]
    .map((x, i) =>
      place(i === 2 ? turret : house, x, 104, [0.73, 1.1, 0.98, 0.73, 1.05, 0.68, 0.93, 1.2][i]),
    )
    .join('')
}
export function landscape(id, night) {
  let trees = '',
    stars = ''
  for (let j = 0; j < 19; j++)
    trees += place(fir, j * 17 + 223, 116 - (j - 9) ** 2 * 0.25, 0.45 + 0.37 * Math.cos(j * 5))
  for (let j = 1; j <= 32; j++)
    stars +=
      '<circle cx="' +
      (196 + ((j * 79) % 321)) +
      '" cy="' +
      (9 + ((j * 43) % 67)) +
      '" r="' +
      (j % 5 === 0 ? 1.25 : 0.67) +
      '"/>'
  return `<svg viewBox="0 0 530 114" preserveAspectRatio="xMaxYMax slice" focusable="false">
    <defs><radialGradient id="talkHaze"><stop stop-color="var(--sky)" stop-opacity=".84"/><stop offset="1" stop-color="var(--sky)" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="390" cy="82" rx="186" ry="98" fill="url(#talkHaze)"/>
    <path d="M208 76Q267 7 311 20T424 13T535 23C468 41 453 34 389 40S307 5 208 76Z" fill="var(--glow)" opacity=".13"/>
    <g class="nightStreak" fill="#fffbda"><path d="M340 15l73-14-72 16Z"/><circle cx="340" cy="16" r="1.6"/></g>
    <g opacity=".84" fill="#ffebbd">${stars}
      <path d="M290 27l1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM247 68l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
      ${night ? '<path d="M286 23a17 17 0 1 0 19 22 14 14 0 0 1-19-22Z"/>' : '<circle cx="286" cy="42" r="16"/>'}
    </g>
    <g fill="none" stroke="#ffefc0" opacity=".45" stroke-width=".7">
      <path d="M210 95Q373-32 523 59M260 87Q397-26 514 40"/>
      <ellipse cx="286" cy="42" rx="26" ry="4" transform="rotate(-16 286 42)"/>
    </g>
    <path fill="#1c3345" opacity=".64" d="M102 105l131-30 17 3 21-19 13 7 21-14 28 23 11-6 36 10 13-9 21 5 40-23 10 5 27-17 60 32v47H102Z"/>
    <path fill="#182b3b" d="M120 110Q180 85 250 75T375 93Q445 61 530 74v40H120Z"/>
    <g fill="#0e1c2b">${skyline(id)}<path d="M30 114Q217 74 292 97T530 79v36Z"/></g>
    <g fill="#0a1625">${trees}<path d="M50 116Q309 88 363 103T530 82v35H50Z"/></g>
  </svg>`
}
