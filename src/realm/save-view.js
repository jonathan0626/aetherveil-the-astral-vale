import { validPreview } from './journeys.js'

// Read the WebGL frame only immediately after a world draw, before the browser
// clears the back buffer. No second world render, HUD or preserveDrawingBuffer.
export function saveView(world, initial) {
  let image = initial
  let canvas,
    ctx,
    sequence = 0
  function capture(deferred = false) {
    try {
      if (!world.width || !world.height) return
      if (!canvas) {
        canvas = document.createElement('canvas')
        canvas.width = 288
        canvas.height = 180
        ctx = canvas.getContext('2d', { alpha: false })
      }
      if (!ctx) return
      const width = Math.min(world.width, world.height * 1.6)
      const height = width / 1.6
      const left = (world.width - width) / 2
      const top = (world.height - height) * 0.46
      ctx.drawImage(world, left, top, width, height, 0, 0, 288, 180)
      const seq = ++sequence
      const accept = (uri) => {
        if (seq === sequence && validPreview(uri)) image = uri
      }
      if (deferred) {
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size > 47000 || seq !== sequence) return
            const reader = new FileReader()
            reader.onload = () => accept(reader.result)
            reader.readAsDataURL(blob)
          },
          'image/jpeg',
          0.78,
        )
      } else {
        // At the pause screen we need the picture before the player can
        // pick a different slot. No asynchronous storage writes on exit.
        accept(canvas.toDataURL('image/jpeg', 0.78))
      }
    } catch {
      // Storage and canvas privacy protections must never prevent a save.
    }
  }
  return {
    capture,
    get image() {
      return image
    },
  }
}
