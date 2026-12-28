// Only the texture paint step needs a canvas. Keep the real terrain,
// tree transforms, visibility, collision and player movement in each test.
export function forestCanvas(t) {
  const original = globalThis.document
  t.after(() => {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  })
  const context = {
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    fill() {},
    fillRect() {},
    lineTo() {},
    moveTo() {},
    bezierCurveTo() {},
    quadraticCurveTo() {},
    stroke() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
}
