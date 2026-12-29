// All stages of a species use the same framing. The difference remains
// visible in the den even when the viewport changes between taps.
export const finalScale = 1.35
const turntable = {
  // Room for the widest wing beat or a full side view of a turning tail.
  lumen: [2.14, 1.98],
  fox: [2.22, 2.04],
  hart: [2.28, 2.16],
  hare: [2.64, 2.29],
  ember: [2.75, 2.52],
  owl: [2.7, 2.56],
  ray: [2.84, 2.45],
  silkmoth: [2.76, 2.39],
}

export function previewFit(id, width, height) {
  const [span, rise] = turntable[id]
  return Math.max(span / Math.max(1, width), rise / Math.max(1, height))
}

export function previewScale(form, elapsed, reduced) {
  if (form !== 3) return 1
  if (reduced || elapsed >= 0.78) return finalScale
  // Ease out of the previous silhouette, briefly lift, then settle.
  const t = elapsed / 0.78
  return finalScale - (finalScale - 1) * (1 - t) ** 3 + 0.046 * Math.sin(t * Math.PI) ** 2
}

export function travelScale(id, form, third, narrow) {
  const base = third ? 1.02 : narrow ? 0.59 : 0.74
  const wings = id === 'owl' && form >= 2 ? 0.92 : 1
  return base * wings * (form === 3 ? finalScale : 1)
}
