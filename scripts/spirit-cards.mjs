// Optional art export. Run locally with Playwright Chromium and a Traditional
// Chinese serif font. Pages serves these stills only to link preview clients.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { spirits } from '../src/realm/bond.js'

const root = new URL('../', import.meta.url)
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.goto(new URL('src/spirits/card.html', root).href)
  for (const [index, spirit] of spirits.entries()) {
    await page.evaluate(async ({ spirit, index, count }) => {
      const { en, zh, id, final, tint } = spirit
      document.body.style.setProperty('--ink', '#' + tint.toString(16).padStart(6, '0'))
      const put = (selector, label) => (document.querySelector(selector).textContent = label)
      put('h1', en)
      put('h2', final[0])
      put('p', zh + '　·　' + final[1])
      put('small', '0' + (index + 1) + '  /  0' + count)
      const image = document.querySelector('img')
      image.src = '../../docs/spirits/' + id + '.webp'
      await image.decode()
      await document.fonts.ready
      if (document.querySelector('h1').scrollWidth > 530) throw new Error('Title overflow')
    }, { spirit, index, count: spirits.length })
    await page.screenshot({
      path: fileURLToPath(new URL('docs/spirits/' + spirit.id + '.jpg', root)),
      quality: 91,
    })
  }
} finally {
  await browser.close()
}
