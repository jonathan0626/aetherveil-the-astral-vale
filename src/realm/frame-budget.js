// Track sustained frame pressure rather than shrinking the picture after a
// single long task. Spend the first two steps on the horizon, not the player.
// Keep the renderer targets stable between changes (reallocation is costly).
const scales = [1, 1, 1, 0.91, 0.82, 0.73, 0.65, 0.58]
export function frameBudget() {
  let step = 0,
    total = 0,
    count = 0,
    spare = 0
  const sample = (ms, engine) => {
    if (!(ms > 0) || ms > 250) return
    total += Math.min(ms, 80)
    if (++count < 16) return
    const mean = total / count
    total = count = 0
    // Five consecutive windows of headroom before a quality upgrade. Allow
    // jitter around both the 30 and 60 Hz refresh-rate plateaus.
    spare = mean < 21 ? spare + 1 : 0
    const next =
      mean > 35
        ? Math.min(step + (mean > 56 ? 2 : 1), scales.length - 1)
        : spare >= 5
          ? Math.max(0, step - 1)
          : step
    if (step === next) return
    step = next
    spare = 0
    engine.setBudget(scales[step], Math.min(2, step))
  }
  sample.reset = () => {
    total = count = spare = 0
  }
  return sample
}

// Projected size grows as the field of view narrows. At the normal 61°
// vertical FOV the factor is one. Clamp a 3× portrait zoom to protect
// the horizon budget. Never coarsen the terrain under the player's feet.
export function terrainFocus(camera) {
  if (!camera?.isPerspectiveCamera) return 1
  return Math.min(
    1.45,
    Math.max(1, camera.projectionMatrix.elements[5] * Math.tan((61 * Math.PI) / 360)),
  )
}

// A sphere about the world origin is safely out of the main pass when
// *its nearest surface* has < 0.1% transmission in exponential-squared fog.
// Use view depth like Three's fog shader, not radial distance at the edges.
export function behindValleyFog(camera, fog, radius) {
  return !!fog?.isFogExp2 && (-camera.matrixWorldInverse.elements[14] - radius) * fog.density > 2.64
}

// Three resolves uniform locations lazily, even for a previously linked
// program. Only touch programs whose driver has reported completion. The
// transfer owns this small snapshot, never mutate the renderer's program list.
export function prepareLandingShaders(pending) {
  let count = 0
  for (const program of pending) {
    if (!program.program) continue
    const ready = program.isReady?.()
    if (ready === false) pending[count++] = program
    else if (ready === true) program.getUniforms?.()
  }
  pending.length = count
  return count === 0
}

// Protect local tells and player input. Only observation, sensing and
// decorative detail can slow down. Physics and quest clocks never do.
export const habitatBudget = Object.freeze({
  slots: 4, workers: 2, beds: 2, radius: 120,
  near: 24, middle: 56, shadows: 34,
})
export function sensePeriod(distance2, pressure = 0) {
  if (distance2 < habitatBudget.near ** 2) return 0.12
  if (distance2 < habitatBudget.middle ** 2) return pressure ? 0.38 : 0.25
  return pressure >= 2 ? 1.2 : 0.68
}
