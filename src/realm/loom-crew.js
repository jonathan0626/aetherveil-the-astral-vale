import { cloudloom } from './valley.js'

const north = Math.PI, east = Math.PI / 2, west = -east

// Change shifts at the same spot. The forecourt stays open for visitors,
// and both residents stay within earshot of the bells, even off duty.
export const loomCrew = {
  iri: {
    id: 'iri', en: 'Iri', zh: '伊璃', role: ['Windweaver', '織風師'], hue: 0x77f3e1,
    start: 5, end: 19, eyes: 1.3, duty: ['Winding kite silk', '纏繞風箏絲線'],
    path: [
      [0, -6, 10, 'rest', east], [5, -6, 10],
      [12, -6.75, 5, 'work', -1.04], [24, -6.75, 5],
      [30, -3.2, 6.5, 'chat', east], [39, -3.2, 6.5],
      [44, -4.8, 3.6, 'look', north], [51, -4.8, 3.6], [60, -6, 10],
    ],
    quiet: [
      [0, -6, 10, 'rest', east], [18, -6, 10],
      [23, -4, 8, 'look', north], [38, -4, 8],
      [43, -6, 10, 'rest', east], [60, -6, 10],
    ],
  },
  kestrel: {
    id: 'kestrel', en: 'Kestrel', zh: '風隼', role: ['Kite courier', '巡空員'], hue: 0xffbd77,
    start: 16, end: 8, eyes: 1.42, duty: ['Testing the wind', '試探風向'],
    path: [
      [0, 5, 4, 'rest', west], [4, 5, 4],
      [10, 7, 7.4, 'look', north], [16, 7, 7.4],
      [21, 5, 10.6, 'work', -0.9], [24, 5, 10.6],
      [30, 3.2, 6.5, 'chat', west], [39, 3.2, 6.5],
      [45, 6.7, 4, 'work', 1.08], [55, 6.7, 4], [60, 5, 4],
    ],
    quiet: [
      [0, 5, 4, 'rest', west], [26, 5, 4],
      [33, 4, 8, 'look', west], [47, 4, 8],
      [54, 5, 4, 'rest', west], [60, 5, 4],
    ],
  },
}

export function loomResidents(stops, resident) {
  const team = Object.values(loomCrew).map(({ path, quiet, ...spec }) =>
    resident({
      ...spec, loom: true, offDuty: false, legs: stops(path, cloudloom), camp: stops(quiet, cloudloom),
    }, cloudloom),
  )
  return { home: cloudloom, team }
}
