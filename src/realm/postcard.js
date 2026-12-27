import { courtSite } from './checkpoint.js'
import { gates, halls, retreats, sites } from './valley.js'

const places = [...sites, ...halls, ...gates, ...retreats.filter((place) => place.en)]
const game = 'https://jonathan0626.github.io/aetherveil-the-astral-vale/'

// Name the vantage point, never a distant landmark across the valley.
export function postcardPlace(position, inside, zh) {
  if (inside) return zh ? courtSite.zh : courtSite.en
  let closest = { en: 'The Astral Vale', zh: '星穹秘境' }
  let limit = 36 ** 2
  for (const place of places) {
    const d = (position.x - place.x) ** 2 + (position.z - place.z) ** 2 + (position.y - place.y) ** 2
    if (d < limit) {
      closest = place
      limit = d
    }
  }
  return zh ? closest.zh : closest.en
}

// Share only the rendered image, the public place name and the game's URL.
// In particular, don't forward the current page's query or the journey name.
export function postcardShare(nav, png, place, zh) {
  if (!nav.share || !nav.canShare || typeof File !== 'function') return null
  const title = 'AETHERVEIL · ' + place
  try {
    const data = {
      files: [new File([png], 'AETHERVEIL-postcard.png', { type: 'image/png' })],
      title,
      text: title + '\n' + game + (zh ? '?lang=zh' : '?lang=en'),
    }
    return nav.canShare(data) ? data : null
  } catch {
    // Restrictions on file sharing must not prevent a local PNG download.
    return null
  }
}

// Composite on a separate surface so the unmarked photo is always available.
export function drawPostcard(card, photo, place) {
  const { width, height } = photo
  card.width = width
  card.height = height
  const ctx = card.getContext('2d', { alpha: false })
  ctx.drawImage(photo, 0, 0)
  const size = Math.min(width * 0.061, height * 0.048)
  const shade = ctx.createLinearGradient(0, height, 0, height - 4.8 * size)
  shade.addColorStop(0, '#040a1bf5')
  shade.addColorStop(0.4, '#060d24b8')
  shade.addColorStop(1, '#060d2400')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(1.85 * size, height - 1.78 * size)
  ctx.scale(size, size)
  // The four-point compass on the title screen, engraved as a small seal.
  ctx.strokeStyle = ctx.fillStyle = '#ffdb93'
  ctx.lineWidth = 0.028
  ctx.beginPath()
  ctx.arc(0, 0, 0.84, 0, Math.PI * 2)
  ctx.stroke()
  ctx.stroke(new Path2D('M-.66 -.66 .66 .66 M-.66 .66 .66 -.66'))
  ctx.stroke(new Path2D('M0 -1.17 .26 -.26 1.17 0 .26 .26 0 1.17 -.26 .26 -1.17 0 -.26 -.26Z'))
  ctx.fill(new Path2D('M0 -.8 .1 -.1 .68 0 .1 .1 0 .8 -.1 .1 -.68 0 -.1 -.1Z'))
  ctx.restore()
  ctx.fillStyle = '#fff4dd'
  ctx.font = '500 ' + size + 'px Fraunces, Georgia, serif'
  ctx.letterSpacing = size * 0.08 + 'px'
  ctx.fillText('AETHERVEIL', 3.5 * size, height - 1.83 * size)
  ctx.fillStyle = '#ffdb93'
  ctx.font = '650 ' + size * 0.57 + 'px Nunito, "Microsoft JhengHei", sans-serif'
  ctx.letterSpacing = size * 0.045 + 'px'
  ctx.fillText(place, 3.55 * size, height - 0.9 * size, width - 4.4 * size)
}
