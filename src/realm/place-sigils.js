// Engraving masters, 24 units across. The map, the travel dial and the
// journal share the strokes. Only the currently selected pin uses the full
// engraving at valley scale. Small pins keep their simple discovery mark.
export const sigils = {
  home: 'M2 12h20M4 12V4l5 2-5 2m16 4V4l-5 2 5 2M3 19v-7h18v7M7 19a5 5 0 0 1 10 0',
  spire: 'M3 21V7l3 4 3-3 3-6 3 6 3 3 3-4v14H3ZM9 21v-5a3 3 0 0 1 6 0v5M12 8v2',
  grove: 'M12 3v16M12 8Q2 10 3 2q8-1 9 6Zm0 3q0-9 9-7 1 7-9 7Zm-2 1q-5-4-5 0t5 5m4-4q5-4 5 0t-5 5M9 19l3 3 3-3',
  observatory: 'M4 14a8 8 0 1 0 16 0 8 8 0 1 0-16 0ZM12 2v3m-2 13 4-10 2 7-6 3Zm7-14 2-2M5 4 3 2',
  abbey: 'M3 17V9l9-7 9 7v8M7 17v-4q0-4 5-6 5 2 5 6v4M3 20q2-2 5 0t5 0 5 0 4 0',
  rift: 'M8 15V6l4-4 4 4v9l-4 7Zm0-9 4 3 4-3m-4 3v13M8 13 3 9l-1 5 6 6m8-7 5-4 1 5-6 6',
  village: 'M2 5h20M6 5v3l-2 3 2 5h12l2-5-2-3V5m-12 3h12M9 16l-1-5 1-3m6 8 1-5-1-3M12 16v6m-3-3h6',
  falls: 'M3 3h10M6 3v8q0 6-4 7m7-15v10m3 7Q8 12 21 7q0 12-9 13Zm0 0 5-7M4 21h4',
  spirefall: 'M7 12Q2 0 7 2q3 1 4 9m2 0q1-9 4-9 5-2 0 10a6 5 0 1 1-10 0ZM9 15v1m6-1v1m-4 2h2',
  canopy: 'M2 12l8-2Q6 7 9 6l5 3q3-6 8-7-1 8-6 10l4 7-6-3q-6 2-7-4M5 19l1 3m-3-1 4-1',
  kiln: 'M5 20C0 15 8 12 5 7l5 3q3-4 1-8 7 4 6 10l3-3q3 9-3 11ZM9 20q-1-4 4-7l2 7',
  vesper: 'M14 2a10 10 0 1 0 8 14A9 9 0 0 1 14 2Zm4 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
  harps: 'M3 3q9 5 18 0l-4 14-5 4-5-4ZM8 7l2 10m2-9v9m4-10-2 10',
  rookery: 'M4 20 16 8M5 19Q2 6 21 3l-3 9-6 1 3 2-10 4ZM9 15V9',
  glasshouse: 'M12 12Q1-2 2 8q0 6 5 6-7 12 5 3 12 9 5-3 5 0 5-6 1-10-10 4Zm0 5v-7L9 4m3 6 3-6',
  library: 'M2 5q6-2 10 2 4-4 10-2v14q-7-2-10 1-3-3-10-1Zm10 2v13M5 10h4m-4 4h4m6-4h4m-4 4h4',
  basin: 'M3 15q9 5 18 0m-15 5q6 2 12 0M3 9h7m-2-4 5 4-5 4m8-10 6 6-6 6',
  mill: 'M10 11 5 4l4-2 3 8 7-5 2 4-8 3 5 7-4 2-3-8-7 5-2-4 8-3ZM12 10v3',
  skyport: 'M2 9a10 6 0 1 0 20 0A10 6 0 1 0 2 9ZM7 15l2 5h6l2-5M3 9h18M12 3q-6 6 0 12 6-6 0-12',
  tidebell: 'M4 17q3-3 3-9a5 5 0 0 1 10 0q0 6 3 9Zm6 3q2 2 4 0M2 6v6m20-6v6',
  moonroot: 'M12 19v-9M8 19l4-4 4 4m-12 2 4-2m12 2-4-2M8 15q-8-2-4-8 2-1 3-1 3-7 9-2l2 3q9 5-2 8M8 9l4 4 4-4',
  carillon: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm9-9v3m0 3v4l4 2m-4 3v3m-9-9h3m12 0h3',
  starbay: 'M12 19q0-6-5-8T2 4q7 0 10 6 3-6 10-6-1 5-5 7t-5 8ZM2 19q3-3 5 0t5 0 5 0 5 0',
  sunfall: 'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  lotusmere: 'M12 20Q3 13 12 3q9 10 0 17ZM8 11 2 8q0 11 10 12 10-1 10-12l-6 3M4 22h16',
  frostveil: 'M12 2v20M4 7l16 10M4 17 20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2-1-4m10 14-1-4 4-2M4 13l4 2-1 4m10-14-1 4 4 2',
  sunpost: 'M2 8h20v12H2ZM2 8l10 8L22 8M6 5l6-3 6 3',
  mistfen: 'M3 2q-2 9 6 9m12-9q2 9-6 9M7 3l1 5-6-2m15-3-1 5 6-2M7 12l5-3 5 3-2 7-3 3-3-3Zm3 2v1m4-1v1',
  orchard: 'M12 8Q2 3 4 14q3 10 8 6 6 4 8-6 2-11-8-6Zm0 0-2-6m2 5q0-5 7-5-2 5-7 5ZM8 11q-2 2 0 5',
  moonsail: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0ZM12 5l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM3 21l4-4m10-10 4-4',
  cloudloom: 'M2 8L12 2l10 6-10 8ZM2 8h20M12 2v14l-2 2 4 2-2 2',
  aqueduct: 'M2 7Q12 1 22 7m0 4Q12 5 2 11m1 0v9m5-11v8m8-8v8m5-6v9M12 13q-6 8 0 9 6-1 0-9Z',
  mirror: 'M2 10Q7 10 12 3q5 7 10 7l-7 4-3 7-3-7Zm5 0 5 3 5-3',
  briar: 'M3 5l1 10 8 5 8-5 1-10-5 6-4-8-4 8Zm1 10 8-2 8 2',
  ember: 'M4 19Q1 11 8 9L6 3q5 0 9 4l5-2-1 8 3 3-9 3-2-4Zm8-9 3 1',
  frost: 'M4 4l5 4 3-2 3 2 5-4v10l-8 8-8-8ZM7 12l2 2m8-2-2 2m-5 3h4',
  crown: 'M2 12q10-15 20 0-10 15-20 0Zm6 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM12 2v3m0 14v3',
  storm: 'M13 2 4 14h7l-1 8 10-13h-7l2-7Z',
  gale: 'M12 3 9 12 2 6l3 9 7 6 7-6 3-9-7 6-3-9Zm0 11v7',
}
const ink = new Map()
export function engraving(g, id, x, y, scale, color, width = 1.7) {
  if (!sigils[id] || typeof Path2D === 'undefined') return
  if (!ink.has(id)) ink.set(id,new Path2D(sigils[id]))
  g.save()
  g.translate(x,y)
  g.scale(scale,scale)
  g.translate(-12,-12)
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = g.lineJoin = 'round'
  g.stroke(ink.get(id))
  g.restore()
}
