const marks = {
  playCall: 'M7 4v16l13-8Z',
  stopCall: 'M6 6h12v12H6Z',
  speaker: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  muted: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  callaggro: 'M2 12h1m3-4v8m4-13v18m4-16v14m4-11v8m3-4h1',
  callwindup: 'M5 12a7 7 0 1 0 7-7M6 3v6m-3-3h6M12 9l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  callattack: 'm4 20 5-5m-4-4 8 8m-3-4 10-10V3l-4 1-9 9',
  callhurt: 'M11 4C6-2-2 8 5 14l7 7 7-7c7-7-2-15-7-9l-2 5 4 2-3 4',
  callenrage: 'M9 21c-7-3-6-9-4-13l3 4c-1-5 4-7 3-10 6 2 5 9 5 9l3-4c3 6 2 11-4 14M9 18l3-5 3 5',
  calldeath: 'M11 2h2l3 6-4 7-4-7zM4 12l5 7m11-7-5 7m-3 2v1',
  stick: 'M12 3a9 9 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 1v3M12 20v3M1 12h3M20 12h3',
  sprint: 'M5 8l4-2 5 3-5 6 5 2 1 5M9 15l-3 4H2m11-10 4 3 4-3M16 2a2 2 0 1 0 .01 0',
  swipe: 'M3 6h18M6 3 3 6l3 3M18 3l3 3-3 3M8 20l-3-6q0-2 4 0V9a2 2 0 0 1 4 0v4l5 1 1 2-1 5',
  guide: 'M12 2v3m0 14v3M2 12h3m14 0h3M12 3a9 9 0 1 0 .01 0M16 8l-2.4 5.6L8 16l2.4-5.6z',
  book: 'M12 7Q8 3 2 5v14q6-2 10 2 4-4 10-2V5q-5-1-10 2v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  bestiary: 'M8 8 2 4q1 6 4 8l-1 2 4 3 1 4h4l1-4 4-3-1-2q3-2 4-8l-6 4-4-5zM8 12l2 1m6-1-2 1m-3 4h2',
  awards:
    'M6 3h12v6c0 9-12 9-12 0zM6 5H2q0 8 5 7M18 5h4q0 8-5 7m-3 3v3l3 3H7l3-3v-3M12 6v5M10 8.5h4',
  landing: 'M12 21 10 13Q2 13 1 4l9 3 2 3 2-3 9-3Q22 13 14 13ZM4 10l-1 5 6-1M20 10l1 5-6-1',
  lanterns: 'M7 8h10l2 11H5ZM5 8l7-5 7 5M12 3V1M9 19v2h6v-2M12 11q4 5 0 6-4-1 0-6Z',
  seals: 'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM4 4l2 2M20 4l-2 2M20 20l-2-2M4 20l2-2',
  chimes: 'M4 17c6-6 0-13 8-13s2 7 8 13ZM10 20q2 3 4 0M12 4V2M2 9l1-3m19 3-1-3',
  frontiers: 'M1 19l6-11 3 4 5-9 8 16zM10 12l-2 4m5-8 2 2 2-2M1 3h6',
  hunt: 'M3 2l5 2 11 12-3 3L4 7zM13 20l7-7m-3 5 4 4',
  gate: 'M3 21V6l3-2v4h4V4h4v4h4V4l3 2v15h-6v-6l-3-2-3 2v6z',
  elites: 'M12 22C3 18 4 12 3 6l9-4 9 4q0 12-9 16ZM8 11l3 3 5-6',
  victory: 'M3 7l5 4 4-8 4 8 5-4-2 10H5zm2 13h14M12 12v2',
  companion:
    'M5 14q7-11 14 0c6 10-5 5-7 5s-13 5-7-5ZM4 6q4 6 0 5T4 6ZM9 2q4 6 0 5T9 2ZM15 2q4 6 0 5T15 2ZM20 6q4 6 0 5T20 6Z',
  circle: 'M12 12c-21-15-2 20 0 0s-20 15 0 0 2 20 0 0-21 15 0 0M12 3a9 9 0 1 0 .01 0',
  rare: 'M6 4h12l4 6-10 11L2 10zm-4 6h20M12 4l-4 6 4 11 4-11z',
  evolution: 'M5 13l7-8 7 8m-14 6 7-8 7 8M3 5h3m-1.5-1.5v3M18 5h3m-1.5-1.5v3',
  ascension: 'M12 21l3-9-3-9-3 9zM7 7 2 4q0 11 6 14M17 7l5-3q0 11-6 14',
  seen: 'M1 12q11-16 22 0-11 16-22 0ZM12 8a4 4 0 1 0 .01 0',
  pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM12 6a3 3 0 1 0 .01 0',
  done: 'M4 13l5 5L20 6',
  star: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
}
export const icon = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + marks[id] + '"/></svg>'
export const get = (id) => document.getElementById(id)
export function selectRow(root, labels, current, choose) {
  root.replaceChildren(
    ...labels.map((name, index) => {
      const b = document.createElement('button')
      b.textContent = name
      b.setAttribute('aria-pressed', String(current === index))
      b.onclick = () => {
        if (b.getAttribute('aria-pressed') === 'true') return
        for (const sibling of root.children)
          sibling.setAttribute('aria-pressed', String(sibling === b))
        choose(index)
      }
      return b
    }),
  )
}
