import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { buildSpirits } from '../scripts/build-spirits.mjs'
import { encounters, encounterPage } from '../src/spirits/story.js'
import { spirits } from '../src/realm/bond.js'

test('only known companion IDs can become destinations', () => {
  for (const input of ['../', '__proto__', 'toString', 'https://example.org/', null])
    assert.throws(() => encounterPage(input, false), RangeError)
})

test('all bilingual encounters have standalone previews, real links and one shared image per pair', async (t) => {
  const folder = await mkdtemp(path.join(tmpdir(), 'aetherveil-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  await buildSpirits(folder)
  const read = (file) => readFile(path.join(folder, file), 'utf8')
  const base = 'https://jonathan0626.github.io/aetherveil-the-astral-vale/'
  const sitemap = await read('sitemap.xml')
  const cards = new Set()
  for (const [i, spirit] of spirits.entries()) {
    const { id } = spirit
    for (const zh of [false, true]) {
      const route = encounterPage(id, zh)
      const html = await read(route)
      const url = base + route
      assert.ok(sitemap.includes('<loc>' + url + '</loc>'))
      assert.doesNotMatch(html, /{{|src=".\/share.js"|href=".\/spirits.css"/)
      assert.match(html, /src=".\/voyage-[\w-]+\.js"/)
      assert.ok(html.includes('rel="canonical" href="' + url + '"'))
      assert.ok(html.includes('property="og:url" content="' + url + '"'))
      assert.ok(html.includes('href="./' + encounterPage(id, !zh) + '"'))
      assert.ok(html.includes('href="./' + encounterPage(spirits[(i + 1) % spirits.length].id, zh) + '"'))
      assert.ok(html.includes('id="play" href="./?lang=' + (zh ? 'zh' : 'en') + '"'))
      assert.ok(html.includes(zh ? spirit.zh : spirit.en))
      assert.ok(html.includes(encounters[id].hint[+zh]))
      const cover = 'spirit-' + id + '.jpg'
      assert.ok(html.includes('property="og:image" content="' + base + cover + '"'))
      cards.add(cover)
    }
    for (const ext of ['webp', 'jpg']) {
      const file = 'spirit-' + id + '.' + ext
      const contents = await readFile(path.join(folder, file))
      assert.ok(contents.length > 10000 && contents.length < 300000)
    }
  }
  assert.equal(cards.size, spirits.length)
  assert.equal((sitemap.match(/<loc>/g) ?? []).length, 4 + 2 * spirits.length)
})
