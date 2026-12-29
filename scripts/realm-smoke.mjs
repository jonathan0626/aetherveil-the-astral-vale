import { radius } from '../src/realm/valley.js'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

// Drive the real WebGL bundle at a known simulation cadence, independent of
// the speed of software rasterisation on CI. No debug hooks in the game.
const route = process.argv[2] ?? 'all'
assert.ok(['desktop', 'touch', 'all'].includes(route), 'Expected desktop, touch or all')
const local = process.env.DEMO_URL ? null : await serve()
const url = local?.url ?? process.env.DEMO_URL
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-background-networking',
  ],
})
const errors = []
async function open(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 790, height: 510 },
    deviceScaleFactor: 0.55,
    hasTouch: touch,
    locale: touch ? 'zh-TW' : 'en-US',
  })
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (r) => {
    if (!r.url().startsWith(url)) errors.push(r.url())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.addInitScript((touch) => {
    if (!localStorage.getItem('magic-park:vale:1'))
      localStorage.setItem(
        'magic-park:vale:1',
        JSON.stringify({
          quality: touch ? 'low' : 'high',
          stock: touch ? { elixir: 1 } : undefined,
          found: touch ? ['grove'] : [],
          places: ['mirror'],
          roster: touch ? { xp: { fox: 198 } } : undefined,
        }),
      )
    let tick = 0,
      id = 0,
      queue = new Map()
    window.requestAnimationFrame = (cb) => {
      queue.set(++id, cb)
      return id
    }
    window.cancelAnimationFrame = (n) => queue.delete(n)
    window.draw = (steps, check) => {
      for (let i = 0; i < steps; i++) {
        const batch = queue
        queue = new Map()
        tick += 115
        for (const run of batch.values()) run(performance.timeOrigin + tick)
      }
      if (check) {
        const gl = document.getElementById('world').getContext('webgl2')
        const pixels = new Uint8Array(32 * 32 * 4)
        gl.readPixels(
          gl.drawingBufferWidth / 2 - 16,
          gl.drawingBufferHeight / 2 - 16,
          32,
          32,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        )
        if (!pixels.some((n, i) => i % 4 !== 3 && n > 25))
          throw new Error('Missing world after transition')
        if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL error')
      }
    }
  }, touch)
  await page.goto(url)
  await load(page)
  assert.equal(await page.getAttribute('body', 'data-mode'), 'title')
  const subtitle =
    (await page.getAttribute('html', 'lang')) === 'zh-Hant' ? '星穹秘境' : 'The Astral Vale'
  assert.equal(await page.textContent('#title h1'), 'AETHERVEIL')
  assert.equal(await page.textContent('#subtitle'), subtitle)
  for (const button of ['enter', 'journeySlot', 'read', 'help']) {
    await visible(page, button)
    assert.ok((await page.locator('#' + button).boundingBox()).height >= 44)
  }
  assert.match(await page.textContent('#journeyNumber'), /01$/)
  assert.ok(await page.innerText('#journeyName'))
  assert.equal(await page.title(), 'AETHERVEIL · ' + subtitle)
  assert.equal(await page.locator('#classic').count(), 0)
  assert.equal(await page.locator('#casting button').count(), 11)
  return page
}
const step = (page, n = 1, test = false) =>
  page.evaluate(([n, test]) => window.draw(n, test), [n, test])
const click = (page, id) => page.locator('#' + id).dispatchEvent('click')
async function load(page) {
  // A cold runner can exhaust the 12 ms budget on each terrain strip.
  // Stop immediately at the title, and fail if loading stops advancing.
  const deadline = Date.now() + 120_000
  let previous, stalled = 0
  for (;;) {
    const { mode, progress } = await page.evaluate(() => {
      for (let i = 0; i < 10 && document.body.dataset.mode === 'loading'; i++) window.draw(1)
      return {
        mode: document.body.dataset.mode,
        progress: document.querySelector('#loadProgress i')?.style.transform,
      }
    })
    if (mode !== 'loading') break
    stalled = progress === previous ? stalled + 1 : 0
    assert.ok(stalled < 5 && Date.now() < deadline, 'World loading stalled at ' + progress)
    previous = progress
  }
  assert.equal(await page.getAttribute('body', 'data-mode'), 'title')
  await step(page, 1, true)
}
async function arrive(page) {
  assert.equal(await page.getAttribute('body', 'data-mode'), 'transfer')
  for (let i = 0; i < 24; i++) {
    await step(page)
    if ((await page.getAttribute('body', 'data-mode')) === 'play') return
  }
  assert.fail('Travel never finished')
}
async function visible(page, id) {
  const box = await page.locator('#' + id).boundingBox()
  const { width, height } = page.viewportSize()
  assert.ok(
    box &&
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= width + 1 &&
      box.y + box.height <= height + 1,
    id + ' is outside the viewport: ' + JSON.stringify(box),
  )
}
async function checkFieldTools(page) {
  const { width, height } = page.viewportSize()
  for (const id of ['miniMap', 'openBag', 'openMap', 'pauseGame']) await visible(page, id)
  const rect = (id) => page.locator('#' + id).boundingBox()
  const dial = await rect('miniMap')
  assert.ok(dial.x + dial.width < width / 2 && dial.y + dial.height / 2 > height / 2)
  const stick = await rect('stick')
  if (stick) assert.ok(dial.y + dial.height < stick.y, 'The minimap covers the joystick')
  const bag = await rect('openBag')
  const map = await rect('openMap')
  const pause = await rect('pauseGame')
  assert.ok(bag.x > width / 2 && bag.y === map.y && map.y === pause.y)
  assert.ok(bag.x + bag.width <= map.x && map.x + map.width <= pause.x)
  for (const potion of ['tonic', 'elixir']) {
    const box = await rect(potion)
    if (box) assert.ok(box.y > map.y + map.height, potion + ' overlaps the menu')
  }
}
async function checkNotices(page) {
  const canonical = await page.getAttribute('link[rel="canonical"]', 'href')
  const preview = await page.getAttribute('meta[property="og:image"]', 'content')
  assert.equal(preview, new URL('social.jpg', canonical).href)
  const cover = await page.request.get(new URL('social.jpg', page.url()).href)
  assert.equal(cover.status(), 200)
  assert.ok(
    (await cover.body()).equals(await readFile(new URL('../docs/social.jpg', import.meta.url))),
  )
  assert.equal(await page.locator('head link[rel="license"][href="./LICENSE.txt"]').count(), 1)
  for (const [file, source] of [
    ['LICENSE.txt', 'LICENSE'],
    ['THIRD_PARTY.txt', 'THIRD_PARTY.md'],
    ['licenses/three.txt', 'node_modules/three/LICENSE'],
    ['licenses/fraunces.txt', 'node_modules/@fontsource-variable/fraunces/LICENSE'],
    ['licenses/nunito.txt', 'node_modules/@fontsource-variable/nunito/LICENSE'],
  ]) {
    const response = await page.request.get(new URL(file, page.url()).href)
    assert.equal(response.status(), 200, file)
    const expected = await readFile(new URL('../' + source, import.meta.url), 'utf8')
    // Deployment and the local checkout can have different line endings.
    assert.equal(
      (await response.text()).replaceAll('\r\n', '\n'),
      expected.replaceAll('\r\n', '\n'),
      file,
    )
  }
}
const journal = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('magic-park:vale:1')))
async function desktopJourney() {
  const page = await open(false)
  await checkNotices(page)
  await click(page, 'help')
  await visible(page, 'resume')
  await click(page, 'close')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'help')
  await page.locator('#read').press('Enter')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'book')
  await click(page, 'close')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'read')
  await page.evaluate(() => document.activeElement.blur())
  await page.keyboard.press('Enter')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'play')
  await step(page, 1, true)
  await visible(page, 'activate')
  await visible(page, 'lesson')
  await checkFieldTools(page)
  await page.keyboard.press('f')
  assert.equal(await page.getAttribute('#fly', 'aria-pressed'), 'false')
  assert.equal(await page.locator('#casting button:visible').count(), 8)
  await visible(page, 'ward')
  await page.keyboard.press('Tab')
  await visible(page, 'frost')
  assert.deepEqual(await page.locator('#casting button:visible small').allTextContents(), [
    'Tab',
    '1',
    '2',
    '3',
    'Q',
    'L',
    'F',
    'G',
  ])
  await page.keyboard.press('g')
  await visible(page, 'spells')
  assert.match(
    await page.textContent('#spells'),
    /1.*Frost lance.*2.*Chain lightning.*3.*Sunburst.*Q.*Aegis/s,
  )
  const lightning = page.locator('#spells [data-spell="arc"]')
  // Keep the cursor stationary until the bridge walk is complete. Linux
  // headless can replay a menu click as camera motion when lock resumes.
  assert.ok(await lightning.isVisible())
  assert.ok(await lightning.isEnabled())
  await lightning.press('Enter')
  assert.equal(await lightning.getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('g')
  await page.keyboard.press('Tab')
  await visible(page, 'nova')
  await page.keyboard.press('e')
  assert.equal((await journal(page)).lesson, 1)
  assert.deepEqual((await journal(page)).opened, ['landing'])
  assert.equal((await journal(page)).gear.armor, 'vest')
  assert.deepEqual((await journal(page)).stock, { tonic: 0, elixir: 0 })
  assert.match(await page.textContent('#haul'), /Common.*8%/)
  await page.keyboard.press('i')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'bestiary')
  assert.equal(await page.locator('#bestiary .beastChoice').count(), 7)
  await visible(page, 'voicePlay')
  assert.equal(await page.locator('#creatureVoice [data-call]').count(), 6)
  if (await page.isDisabled('#voicePlay')) await click(page, 'voiceSound')
  await click(page, 'voicePlay')
  assert.ok(await page.locator('#creatureVoice.playing').count())
  await page.locator('.beastChoice').first().dispatchEvent('click')
  assert.equal(await page.locator('#creatureVoice.playing').count(), 0)
  await page.locator('#creatureVoice [data-call=attack]').dispatchEvent('click')
  assert.equal(
    await page.locator('#creatureVoice [data-call=attack]').getAttribute('aria-pressed'),
    'true',
  )
  await click(page, 'voiceSound')
  assert.ok(await page.isDisabled('#voicePlay'))
  await click(page, 'awardsTab')
  const claim = page.locator('#awards [data-claim="landing"]')
  assert.ok(await claim.isVisible())
  assert.ok(await claim.isEnabled())
  await claim.press('Enter')
  assert.equal(await page.locator('#awards [data-claim="landing"]:enabled').count(), 0)
  const rewarded = await journal(page)
  assert.deepEqual(rewarded.claimed, ['landing'])
  assert.equal(rewarded.progress.shard, 1)
  await page.keyboard.press('u')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'play')
  await page.keyboard.press('b')
  await visible(page, 'wear')
  assert.equal(await page.locator('#rack button').count(), 7)
  assert.ok(await page.locator('#rack [data-item=aegis].sealed').count())
  await click(page, 'showHero')
  await step(page, 2, true)
  await visible(page, 'portrait')
  await click(page, 'portraitZoom')
  await click(page, 'portraitMount')
  await page.keyboard.press('ArrowRight')
  await step(page, 2, true)
  assert.equal(await page.getAttribute('#portraitZoom', 'aria-pressed'), 'true')
  await click(page, 'portraitBack')
  await visible(page, 'wear')
  await click(page, 'forgeTab')
  await visible(page, 'workshop')
  assert.equal(await page.locator('#crests button').count(), 7)
  assert.equal(await page.locator('#crestAction svg').isVisible(), true)
  assert.ok(await page.locator('#enhance-wand').isDisabled())
  await click(page, 'gearTab')
  await page.locator('[data-item=none]').dispatchEvent('click')
  await click(page, 'wear')
  assert.equal((await journal(page)).gear.armor, 'none')
  await page.keyboard.press('b')
  await step(page, 1, true)
  await page.keyboard.press('v')
  await step(page, 1, true)
  assert.equal(await page.getAttribute('#switch', 'aria-pressed'), 'true')
  assert.equal(await page.getAttribute('#fly', 'aria-pressed'), 'false')
  assert.equal(await page.textContent('#armor b'), '0%')
  assert.match(await page.textContent('#goal'), /The Astral Court\s+·\s+163 m/)
  await page.keyboard.down('w')
  await step(page, 5)
  await page.keyboard.up('w')
  await page.keyboard.press('v')
  assert.equal(await page.getAttribute('#switch', 'data-view'), 'front')
  await page.keyboard.press('v')
  assert.equal(await page.getAttribute('#switch', 'data-view'), 'first')
  assert.match(await page.textContent('#goal'), /16[01] m/)
  await visible(page, 'chimeHint')
  await page.keyboard.press('e')
  await page.keyboard.press('f')
  await page.keyboard.press('v')
  await step(page, 3, true)
  assert.equal(await page.getAttribute('#switch', 'aria-pressed'), 'true')
  await page.keyboard.press('m')
  await step(page, 1, true)
  await visible(page, 'go')
  await page.locator('#destinations button').nth(5).dispatchEvent('click')
  assert.equal(await page.innerText('#go'), 'Track')
  await click(page, 'go')
  await step(page, 2, true)
  assert.match(await page.textContent('#goal'), /Frostfall/)
  await page.keyboard.press('f')
  await page.keyboard.press('t')
  await page.keyboard.press('p')
  await step(page)
  await click(page, 'resume')
  await step(page, 2, true)
  assert.equal(await page.getAttribute('body', 'data-mode'), 'play')
  // Cross the full bridge at flight speed. The pedestal should stop the
  // rider in reach of the crystal, not behind a collider on the bridge.
  await page.keyboard.press('m')
  await page.locator('#destinations button').first().dispatchEvent('click')
  await click(page, 'go')
  await arrive(page)
  await step(page)
  await page.keyboard.press('f')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  // Read back a small sample after each short burst. This keeps the software
  // GPU queue bounded on shared CI runners and checks the crossing itself.
  assert.equal(await page.getAttribute('#fly', 'data-short'), 'Land')
  for (let batch = 0; batch < 16; batch++) await step(page, 4, true)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await visible(page, 'activate')
  await page.keyboard.press('e')
  await step(page, 2, true)
  const score = () =>
    page.evaluate(() => ({
      displayed: document.querySelector('#score').textContent,
      saved: JSON.parse(localStorage.getItem('magic-park:vale:1')).found,
    }))
  assert.deepEqual(await score(), { displayed: '1 / 5', saved: ['spire'] })
  // Exercise compass overrides after the bridge route so neither test
  // depends on a waypoint selected by the other.
  await page.keyboard.press('j')
  await visible(page, 'trailTrack')
  assert.equal(await page.locator('#trailIndex button').count(), 8)
  await page.locator('#trailIndex button').nth(4).dispatchEvent('click')
  assert.equal(await page.textContent('#trailName'), 'Moonlit tracks')
  assert.ok(await page.locator('#trailWarp').isHidden())
  await click(page, 'trailTrack')
  await step(page, 2, true)
  assert.equal((await journal(page)).trail, 'hare')
  assert.match(await page.textContent('#goal'), /Moonveil/)
  assert.match(await page.textContent('#chimeHint'), /0 \/ 3/)
  await page.keyboard.press('j')
  await click(page, 'trailTrack')
  assert.equal((await journal(page)).trail, null)
  console.log('Spirit atlas, rumor privacy and unpinning passed.')
  const beforeReload = (await journal(page)).position
  assert.ok(beforeReload.flying && beforeReload.z < 20)
  await page.reload()
  await load(page)
  assert.deepEqual(await score(), { displayed: '1 / 5', saved: ['spire'] })
  assert.deepEqual((await journal(page)).claimed, ['landing'])
  assert.equal((await journal(page)).progress.shard, 1)
  assert.equal((await journal(page)).gear.armor, 'none')
  assert.deepEqual((await journal(page)).opened, ['landing'])
  console.log('Bridge chest, equipment, palace seal and saved progress passed.')
  await click(page, 'language')
  assert.equal(await page.getAttribute('html', 'lang'), 'zh-Hant')
  await click(page, 'read')
  assert.equal(await page.textContent('#grimoire h2'), '魔法書')
  await click(page, 'battlePage')
  await click(page, 'friendTab')
  await step(page, 2, true)
  assert.equal(await page.getAttribute('body', 'data-mode'), 'den')
  assert.ok(await page.locator('#denRest').isHidden())
  await visible(page, 'denTrack')
  assert.equal(await page.locator('#denTabs [data-spirit]:visible').count(), 4)
  await click(page, 'denFlip')
  assert.equal(await page.locator('#denTabs [data-spirit]:visible').count(), 4)
  await visible(page, 'denMystery')
  assert.ok(await page.locator('#denTry').isHidden())
  assert.ok(
    await page
      .locator('#denNote')
      .innerText()
      .then((s) => s.includes('月瀑')),
  )
  await click(page, 'denFlip')
  for (const id of ['owl', 'ray', 'fox']) {
    await page.locator('[data-spirit="' + id + '"]').dispatchEvent('click')
    await click(page, 'denForm2')
    await click(page, 'denTry')
    await step(page, 1, true)
    assert.ok(await page.locator('#denRest').isHidden())
    assert.ok(await page.locator('#denEvolve').isHidden())
    await visible(page, 'denTrack')
  }
  await click(page, 'denClose')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'book')
  assert.equal(await page.getAttribute('#battlePage', 'aria-pressed'), 'true')
  await click(page, 'close')
  await click(page, 'enter')
  await step(page, 1, true)
  assert.equal(await page.getAttribute('#fly', 'aria-pressed'), 'true')
  await page.keyboard.press('p')
  await step(page)
  await click(page, 'pauseSaves')
  await click(page, 'saveNow')
  const afterReload = (await journal(page)).position
  assert.ok(Math.hypot(afterReload.x - beforeReload.x, afterReload.z - beforeReload.z) < 1)
  assert.ok(Math.abs(afterReload.y - beforeReload.y) < 1)
  await click(page, 'close')
  await click(page, 'resume')
  // The previous visit ended at the palace. Travel explicitly to the
  // bridge before starting its chime and companion sequence.
  await page.keyboard.press('m')
  await page.locator('#destinations button').first().dispatchEvent('click')
  await click(page, 'go')
  await arrive(page)
  await step(page, 1, true)
  await page.keyboard.press('3')
  await step(page, 2, true)
  await page.keyboard.press('1')
  await step(page, 2, true)
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem('magic-park:vale:1')).chimes),
    ['bridge'],
  )
  assert.deepEqual((await journal(page)).friends, [])
  await page.keyboard.press('e')
  await visible(page, 'meetAccept')
  assert.equal(await page.getAttribute('#meeting', 'data-phase'), 'ready')
  await click(page, 'meetAccept')
  await step(page, 2, true)
  assert.deepEqual((await journal(page)).friends, ['lumen'])
  await visible(page, 'bondMeter')
  await page.keyboard.press('g')
  await click(page, 'friendTab')
  await step(page, 2, true)
  await visible(page, 'denRest')
  assert.equal(await page.locator('#denColors button:enabled').count(), 1)
  await click(page, 'denRest')
  assert.equal((await journal(page)).drake.resting, true)
  await click(page, 'denRest')
  assert.equal((await journal(page)).drake.resting, false)
  await click(page, 'denClose')
  await click(page, 'close')
  await page.keyboard.press('v')
  await step(page, 2, true)
  await page.keyboard.press('k')
  await step(page)
  assert.equal(await page.getAttribute('body', 'data-mode'), 'photo')
  await visible(page, 'photoSave')
  await click(page, 'photoGrid')
  await page.locator('[data-film="1"]').dispatchEvent('click')
  await page.keyboard.press('ArrowLeft')
  await step(page)
  assert.equal(await page.getAttribute('#photoGrid', 'aria-pressed'), 'true')
  const download = page.waitForEvent('download', { timeout: 15000 })
  await click(page, 'photoSave')
  const png = await download
  assert.match(png.suggestedFilename(), /^AETHERVEIL-\d+\.png$/)
  assert.equal(await png.failure(), null)
  await png.delete()
  await click(page, 'photoPostcard')
  await visible(page, 'photoCard')
  await page.waitForSelector('#photoDownload:enabled')
  const postcard = page.waitForEvent('download', { timeout: 15000 })
  await click(page, 'photoDownload')
  const print = await postcard
  assert.match(print.suggestedFilename(), /^AETHERVEIL-postcard-\d+\.png$/)
  assert.equal(await print.failure(), null)
  await print.delete()
  await click(page, 'photoBack')
  await visible(page, 'photoSave')
  await page.keyboard.press('k')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'play')
  await page.keyboard.press('v')
  await page.keyboard.press('v')
  await step(page)
  console.log('Companion preview, awakening, rest, summoning and PNG download passed.')
  await page.keyboard.press('2')
  await step(page, 2, true)
  assert.equal(await page.locator('#bloom').isDisabled(), true)
  console.log('Language switch, spellbook, all spells and first chime passed.')
  await page.keyboard.press('m')
  await click(page, 'atlasGates')
  await visible(page, 'go')
  assert.equal(await page.locator('#destinations button').count(), 7)
  await page.locator('#destinations button').nth(1).dispatchEvent('click')
  assert.equal(await page.innerText('#go'), '追蹤')
  await page.locator('#destinations button').first().dispatchEvent('click')
  assert.equal(await page.innerText('#go'), '傳送')
  // Run this chord in the unlocked fallback. Headless platforms can turn
  // absolute CDP mouse positions into relative motion under pointer lock.
  // Travel, aiming and hit detection all run through the production controls.
  await page.locator('#world').evaluate((canvas) => {
    canvas.requestPointerLock = undefined
  })
  await click(page, 'go')
  await arrive(page)
  await step(page, 1, true)
  await visible(page, 'foe')
  assert.ok(await page.locator('#hud.targeting').count(), 'No sentry in sight at the gate')
  await page.mouse.move(395, 255)
  await page.mouse.down({ button: 'right' })
  await step(page, 1, true)
  assert.ok(await page.locator('#hud.aiming').count())
  assert.ok(await page.locator('#hud.targeting').count(), 'Expected a clear shot after travel')
  const enemyHealth = () => page.locator('#foe i').evaluate((bar) => bar.style.transform)
  const beforeShot = await enemyHealth()
  await page.mouse.down({ button: 'left' })
  await step(page, 1, true)
  assert.ok(await page.locator('#hud.hit').count())
  assert.notEqual(await enemyHealth(), beforeShot, 'The aimed shot must damage the sentry')

  await page.locator('#world').evaluate((canvas) => {
    delete canvas.requestPointerLock
  })
  for (const [key, id] of [
    ['1', 'frost'],
    ['q', 'ward'],
    ['2', 'arc'],
  ]) {
    // Keep the moving sentry frozen for the aimed volley, then shatter
    // before it thaws. An early shatter lets it dodge the remaining bolts.
    if (id === 'arc') {
      for (let n = 0; n < 4; n++) await step(page, 4, true)
      assert.ok(await page.locator('#hud.targeting').count())
    }
    await page.keyboard.press(key)
    await step(page, 1, true)
    assert.ok(await page.locator('#' + id).isDisabled())
  }
  await page.mouse.up({ button: 'left' })
  await page.mouse.up({ button: 'right' })
  assert.ok((await journal(page)).progress.xp > 0, 'First kill should grant persistent XP')
  assert.equal((await journal(page)).bestiary['warden:mirror'], 1)
  await visible(page, 'huntLoot')
  await page.keyboard.down('d')
  await page.keyboard.press('ControlLeft')
  await page.keyboard.up('d')
  await step(page, 1, true)
  assert.ok(await page.locator('#hud.rolling:not(.aiming)').count())
  assert.equal(await page.getAttribute('#stamina', 'aria-valuenow'), '76')
  assert.equal((await journal(page)).progress.coins, 11)
  await page.keyboard.press('m')
  assert.ok(await page.locator('#go').isDisabled())
  assert.equal(await page.innerText('#go'), '戰鬥中')
  console.log(
    'Gate buffering, hostile NPCs, aimed shot, gold, stamina and combat travel lock passed.',
  )
  await page.close()
  console.log('Walking, guidance, ascent, chase view, atlas, sky and resume passed.')
}

async function touchJourney() {
  const phone = await open(true)
  await phone.tap('#help')
  await phone.tap('#spellsTab')
  assert.equal(await phone.textContent('#grimoire h2'), '魔法書')
  await phone.tap('#bestiaryTab')
  const plate = phone.locator('#beastPlate img')
  await plate.evaluate((img) => img.decode())
  assert.ok(await plate.isVisible())
  await phone.tap('#awardsTab')
  assert.ok(await phone.locator('#awards').isVisible())
  await phone.tap('#guideTab')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'guide')
  await phone.tap('#close')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'title')
  console.log('Bestiary, single-use reward, saved kill and touch chapter navigation passed.')
  await phone.tap('#enter')
  await step(phone, 1, true)
  for (const id of [
    'stick',
    'fly',
    'switch',
    'spell',
    'pauseGame',
    'roll',
    'attack',
    'sight',
    'kit',
    'lasso',
    'blink',
    'nova',
    'bloom',
    'openBook',
  ])
    await visible(phone, id)
  await phone.tap('#kit')
  for (const id of ['frost', 'arc', 'pulse', 'ward']) await visible(phone, id)
  await phone.tap('#kit')
  await visible(phone, 'nova')
  assert.equal(await phone.textContent('#chestTier'), '普通')
  await phone.tap('#activate')
  await step(phone)
  assert.equal((await journal(phone)).gear.armor, 'vest')
  await visible(phone, 'life')
  assert.equal(await phone.textContent('#armor b'), '8%')
  await phone.tap('#openBook')
  await phone.tap('#friendTab')
  await step(phone, 1, true)
  assert.equal(await phone.textContent('#denName'), '花梨')
  assert.equal((await journal(phone)).roster.xp.fox, 210)
  await visible(phone, 'denEvolve')
  await phone.tap('#denEvolve')
  await step(phone, 2, true)
  assert.deepEqual((await journal(phone)).roster.evolved, ['fox'])
  await phone.tap('#denPreview [data-stage="3"]')
  await phone.tap('#denTry')
  await step(phone, 1, true)
  assert.equal(await phone.getAttribute('#denPreview', 'data-form'), '3')
  assert.deepEqual((await journal(phone)).roster.evolved, ['fox'])
  await phone.tap('#denClose')
  await phone.tap('#close')
  await step(phone, 1, true)
  await phone.tap('#switch')
  await step(phone, 1, true)
  assert.equal(await phone.getAttribute('#switch', 'aria-pressed'), 'true')
  assert.equal(await phone.getAttribute('#fly', 'aria-pressed'), 'false')
  await phone.tap('#switch')
  assert.equal(await phone.getAttribute('#switch', 'data-view'), 'front')
  await phone.tap('#switch')
  await phone.tap('#pauseGame')
  await phone.selectOption('#quality', 'high')
  const applyText = await phone.textContent('#resume')
  await phone.tap('#takePhoto')
  await step(phone)
  await visible(phone, 'photoGrid')
  await phone.tap('#photoClose')
  assert.equal(await phone.inputValue('#quality'), 'high')
  assert.equal(await phone.textContent('#resume'), applyText)
  await phone.selectOption('#quality', 'low')
  await phone.tap('#resume')
  await step(phone)
  await phone.tap('#openBag')
  await visible(phone, 'wear')
  await phone.tap('#showHero')
  await step(phone, 2, true)
  await visible(phone, 'portraitZoom')
  await phone.tap('#portraitLeft')
  await phone.tap('#portraitBack')
  await phone.tap('#forgeTab')
  await visible(phone, 'crestAction')
  await phone.tap('#crests [data-key="storm"]')
  assert.match(await phone.textContent('#crestInfo'), /雷翼/)
  assert.equal(await phone.innerText('#crestAction'), '挑戰')
  assert.ok(await phone.locator('#crestAction svg').isVisible())
  await phone.tap('#gearTab')
  await phone.tap('#findLoot')
  assert.equal(await phone.locator('#destinations button').count(), 19)
  assert.equal(await phone.locator('#destinations .prize').count(), 7)
  await visible(phone, 'go')
  await phone.tap('#close')
  await step(phone)
  await phone.tap('#elixir')
  await step(phone)
  assert.equal((await journal(phone)).stock.elixir, 0)
  assert.ok(await phone.locator('#elixir.powered').count())
  await checkFieldTools(phone)
  const fraction = await phone.locator('#elixir').evaluate((el) =>
    Number(el.style.getPropertyValue('--remaining')),
  )
  assert.ok(fraction > 0 && fraction <= 1)
  await phone.tap('#fly')
  await phone.tap('#switch')
  await step(phone, 2, true)
  await phone.tap('#openMap')
  await visible(phone, 'go')
  await phone.locator('#destinations button').nth(2).tap()
  assert.equal(await phone.textContent('#go'), '傳送')
  await phone.tap('#go')
  await arrive(phone)
  await step(phone, 1, true)
  assert.equal(await phone.getAttribute('#fly', 'aria-pressed'), 'false')
  assert.equal(await phone.textContent('#score'), '1 / 5')
  await phone.setViewportSize({ width: 760, height: 360 })
  await step(phone, 2, true)
  await checkFieldTools(phone)
  await phone.tap('#miniMap')
  await visible(phone, 'go')
  await phone.tap('#close')
  await step(phone, 1, true)
  await phone.tap('#openBook')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'book')
  await phone.emulateMedia({ reducedMotion: 'reduce' })
  await phone.tap('#friendTab')
  await step(phone, 2, true)
  await visible(phone, 'denRest')
  await visible(phone, 'denPreview')
  assert.equal(await phone.getAttribute('#denPreview', 'data-form'), '2')
  await phone.tap('#denClose')
  console.log('Regional bonds, previews, evolution and landscape controls passed.')
  await phone.tap('#close')
  await phone.tap('#nova')
  await step(phone, 1, true)
  assert.ok(await phone.locator('#nova').isDisabled())
  await phone.tap('#openMap')
  await phone.tap('#atlasGates')
  await visible(phone, 'go')
  await phone.tap('#go')
  await arrive(phone)
  await step(phone, 1, true)
  await phone.tap('#attack')
  await step(phone, 1, true)
  assert.ok(await phone.locator('#hud.hit').count())
  // Hold the stick with one thumb and tap dodge with the other. A second
  // finger sends pointerdown/up without the primary touch's click event.
  const session = await phone.context().newCDPSession(phone)
  const point = async (selector, id, offset = 0) => {
    const { x, y, width, height } = await phone.locator(selector).boundingBox()
    return { id, x: x + width / 2 + offset, y: y + height / 2 }
  }
  const touch = (type, ...touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const stick = await point('#stick', 1, -20)
  await touch('touchStart', stick)
  await touch('touchStart', stick, await point('#roll', 2))
  await step(phone, 1, true)
  assert.ok(await phone.locator('#hud.rolling').count())
  assert.ok(await phone.locator('#roll').isDisabled())
  await touch('touchEnd')
  await session.detach()
  // Return to a lit seal with the new journal format. An equipped fox
  // must stay in the party while we answer the wild owl's song.
  await phone.evaluate(() => {
    const key = 'magic-park:vale:1'
    const journal = JSON.parse(localStorage.getItem(key))
    journal.found.push('rift')
    localStorage.setItem(key, JSON.stringify(journal))
  })
  await phone.setViewportSize({ width: 390, height: 844 })
  await phone.reload()
  await load(phone)
  await phone.tap('#enter')
  await step(phone, 2, true)
  await phone.tap('#openMap')
  await phone.tap('#atlasSpirits')
  await phone.locator('#trailIndex button').nth(2).tap()
  await visible(phone, 'trailWarp')
  await phone.tap('#trailWarp')
  await arrive(phone)
  await step(phone, 2, true)
  await visible(phone, 'activate')
  assert.ok(!(await journal(phone)).friends.includes('owl'))
  assert.equal((await journal(phone)).trail, 'owl')
  await phone.tap('#trailShortcut')
  assert.equal(await phone.textContent('#trailName'), '凜羽')
  await phone.tap('#close')
  await step(phone, 1, true)
  await phone.tap('#activate')
  await visible(phone, 'meetAccept')
  assert.equal(await phone.textContent('#meetName'), '凜羽')
  await phone.tap('#meetAccept')
  await phone.tap('#meetKeys [data-note="0"]')
  assert.match(await phone.textContent('#meetStatus'), /再試/)
  for (const note of [1, 0, 2, 1]) await phone.tap('#meetKeys [data-note="' + note + '"]')
  assert.equal(await phone.getAttribute('#meeting', 'data-phase'), 'ready')
  assert.ok(!(await journal(phone)).friends.includes('owl'))
  await phone.tap('#meetAccept')
  await step(phone, 2, true)
  const after = await journal(phone)
  assert.ok(after.friends.includes('owl'))
  assert.equal(after.roster.selected, 'fox')
  assert.equal(after.tasks.owl, undefined)
  assert.equal(after.trail, null)
  await phone.tap('#openMap')
  await phone.tap('#atlasSpirits')
  await phone.locator('#trailIndex button').nth(2).tap()
  await phone.tap('#trailTrack')
  await step(phone, 1, true)
  assert.equal(await phone.textContent('#denName'), '凜羽')
  await phone.tap('#denClose')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'map')
  assert.equal(await phone.textContent('#trailName'), '凜羽')
  console.log('Wild owl, melody retry, touch invitation and active companion passed.')
  // The browser may dismiss a native panel without a cancel event.
  // Switching rapidly, pausing while steering, and reentering photo mode
  // should always leave one visible surface and restore input.
  await phone.evaluate(() => document.getElementById('panel').close())
  await phone.waitForSelector('body[data-mode=play]', { state: 'attached' })
  await phone.keyboard.press('g')
  await phone.keyboard.press('g')
  await phone.keyboard.press('p')
  await phone.keyboard.press('p')
  await phone.keyboard.press('m')
  await phone.keyboard.press('Escape')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'play')
  await phone.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'paused')
  await phone.tap('#resume')
  await phone.keyboard.press('k')
  await phone.evaluate(() => document.querySelector('dialog[open]').close())
  await phone.waitForSelector('body[data-mode=play]', { state: 'attached' })
  await phone.evaluate(() =>
    localStorage.setItem('magic-park:vale:1', JSON.stringify({ sound: false, quality: 'low' })),
  )
  await phone.reload()
  await load(phone)
  await phone.tap('#enter')
  await step(phone, 2, true)
  await visible(phone, 'lesson')
  await phone.tap('#nextStep')
  assert.equal((await journal(phone)).lesson, 1)
  await phone.tap('#lasso')
  await step(phone)
  assert.ok(await phone.locator('#hud.wildLock').count())
  await phone.tap('#attack')
  await step(phone, 13, true)
  await visible(phone, 'reel')
  assert.ok(await phone.locator('#reel.ready').count())
  await phone.tap('#attack')
  await step(phone, 2, true)
  assert.deepEqual((await journal(phone)).friends, ['lumen'])
  assert.equal(await phone.getAttribute('#lasso', 'aria-pressed'), 'false')
  await phone.tap('#pauseGame')
  await phone.tap('#training')
  await phone.tap('#resume')
  await step(phone)
  assert.ok(await phone.locator('#lesson').isHidden())
  console.log('Modal recovery, tutorial, touch throw, timed capture and saved bond passed.')
  // Keep the old slot byte-for-byte while starting the entire guide over.
  await phone.reload()
  await load(phone)
  const first = await phone.evaluate(() => localStorage.getItem('magic-park:vale:1'))
  const switchJourney = async (n) => {
    await phone.tap('#journeySlot')
    assert.equal(await phone.locator('#saveList article').count(), 3)
    const target = `[data-slot="${n}"] .chooseSlot`
    const fresh = await phone.locator(`[data-slot="${n}"].empty`).count()
    if (fresh) {
      await phone.tap(target)
      await phone.fill('#slotName', '星月之旅 ' + n)
    }
    await Promise.all([phone.waitForEvent('load'), phone.tap(fresh ? '#editorDone' : target)])
    await load(phone)
    assert.equal(
      await phone.evaluate(() => localStorage.getItem('magic-park:vale:active')),
      'magic-park:vale:' + n,
    )
  }
  await switchJourney(2)
  assert.equal(await phone.textContent('#journeyNumber'), '存檔 02')
  assert.equal(await phone.innerText('#journeyName'), '星月之旅 2')
  await phone.tap('#enter')
  await step(phone, 1, true)
  // Existing journals above start on the bridge. A new journey must first
  // be able to reach Lyra and take her route to the same tutorial.
  const slotTwo = () => phone.evaluate(() => JSON.parse(localStorage.getItem('magic-park:vale:2')))
  assert.equal((await slotTwo()).position.court, true)
  assert.ok(await phone.isHidden('#lesson'))
  await phone.keyboard.down('w')
  await step(phone, 8)
  await phone.keyboard.up('w')
  await step(phone, 2, true)
  await visible(phone, 'activate')
  await phone.tap('#activate')
  await visible(phone, 'nextLine')
  assert.ok(await phone.isHidden('#accept'))
  assert.ok(await phone.isHidden('#askLyra'))
  await phone.tap('#nextLine')
  const secondLine = await phone.textContent('#words')
  await phone.tap('#recall')
  assert.ok(await phone.isVisible('#talkHistory'))
  assert.equal(await phone.locator('#talkHistory li').count(), 2)
  assert.equal(await phone.textContent('#talkHistory li:last-child span'), secondLine)
  await phone.tap('#historyBack')
  assert.equal(await phone.textContent('#words'), secondLine)
  await phone.tap('#close')
  await step(phone, 2)
  assert.equal((await slotTwo()).departure, 'meet')
  await phone.tap('#activate')
  await step(phone, 3, true)
  assert.equal(await phone.locator('#talkHistory li').count(), 1)
  await phone.tap('#dialogueSound')
  assert.equal((await slotTwo()).sound, true)
  await phone.tap('#dialogueSound')
  for (let line = 0; line < 3; line++) {
    assert.ok(await phone.isHidden('#askTale'))
    await phone.tap('#nextLine')
  }
  assert.equal((await slotTwo()).departure, 'doors')
  await step(phone, 3, true)
  await visible(phone, 'accept')
  assert.match(await phone.textContent('#speakerName'), /黎菈/)
  await step(phone, 2, true)
  const beforeTalk = await slotTwo()
  const stoppedAt = await phone.textContent('#valeTime')
  await phone.tap('#askTale')
  await phone.fill('#topic', '妳的哥哥在哪裡？')
  await phone.tap('#taleQuery button')
  await phone.tap('[data-reply="healer"]')
  assert.equal((await slotTwo()).chronicle.lead, 'healer')
  await phone.tap('#taleBack')
  await phone.tap('#askLyra')
  await step(phone, 10, true)
  await visible(phone, 'routeQuestion')
  assert.ok(await phone.isHidden('#askTale'))
  assert.ok(await phone.isHidden('#accept'))
  assert.ok(await phone.isHidden('#words'))
  assert.ok(await phone.evaluate(() => {
    const box = (id) => document.getElementById(id).getBoundingClientRect()
    return box('askLyra').top - box('talkHead').bottom >= 12 &&
      box('close').left - box('dialogueSound').right >= 7 &&
      box('dialogueSound').left - box('recall').right >= 7
  }), 'Lyra’s directory and tools need space below and between controls')
  assert.equal(await phone.locator('#hallRoutes .hallPlate').count(), 5)
  await phone.tap('#recall')
  await phone.tap('#historyBack')
  await phone.tap('#askLyra')
  await visible(phone, 'askTale')
  assert.ok(await phone.isHidden('#hallRoutes'))
  await phone.tap('#askLyra')
  assert.equal(await phone.textContent('#valeTime'), stoppedAt)
  assert.equal(await phone.locator('#hallRoutes button').count(), 5)
  assert.deepEqual((await slotTwo()).position, beforeTalk.position)
  await phone.tap('[data-route="orrery"]')
  await step(phone, 6, true)
  assert.match(await phone.textContent('#chimeHint'), /日曜星儀/)
  assert.equal(await phone.textContent('#actionName'), '結束引路')
  await phone.tap('#activate')
  await step(phone, 5, true)
  assert.match(await phone.textContent('#actionName'), /黎菈/)
  await phone.tap('#activate')
  await step(phone, 1, true)
  await visible(phone, 'accept')
  assert.ok(await phone.isHidden('#hallRoutes'))
  await phone.tap('#accept')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'play')
  await step(phone, 10, true)
  await visible(phone, 'miniMap')
  await phone.keyboard.down('w')
  await step(phone, 20, true)
  await phone.keyboard.up('w')
  assert.match(await phone.textContent('#actionName'), /推開南門/)
  assert.ok(await phone.locator('#hud.indoors').count())
  await phone.tap('#activate')
  assert.equal((await slotTwo()).departure, 'road')
  await step(phone, 9)
  await phone.keyboard.down('w')
  await step(phone, 15, true)
  assert.ok(!(await slotTwo()).position.court)
  assert.ok((await slotTwo()).position.z < -88)
  await visible(phone, 'lesson')
  // Follow the full span on foot. Small batches keep software GL responsive.
  await phone.keyboard.down('Shift')
  for (let i = 0; i < 30; i++) {
    await step(phone, 8)
    if (
      (await phone.textContent('#goal')).startsWith('長橋  ·') &&
      (await phone.isVisible('#activate')) &&
      (await phone.textContent('#actionName')).includes('開啟寶箱')
    )
      break
  }
  await phone.keyboard.up('Shift')
  await phone.keyboard.up('w')
  await step(phone, 2, true)
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'play')
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#lessonLine'), /^1 \/ 10/)
  await phone.tap('#activate')
  await step(phone)
  assert.equal(await phone.evaluate(() => localStorage.getItem('magic-park:vale:1')), first)
  const other = await slotTwo()
  assert.equal(other.lesson, 1)
  assert.deepEqual(other.friends, [])
  assert.match(other.preview, /^data:image\/jpeg;base64,/)
  await phone.tap('#pauseGame')
  await step(phone)
  await phone.tap('#pauseSaves')
  await phone.tap('#saveNow')
  assert.match(await phone.textContent('#saveStatus'), /已儲存/)
  await phone.tap('[data-slot="2"] .renameSlot')
  await phone.fill('#slotName', '銀河漫遊')
  await phone.tap('#editorDone')
  assert.equal(await phone.innerText('[data-slot="2"] strong'), '銀河漫遊')
  assert.equal(
    await phone.locator('[data-slot="2"] img').evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth
    }),
    288,
  )
  await phone.tap('#close')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'paused')
  await phone.tap('#returnHome')
  await switchJourney(3)
  await phone.tap('#journeySlot')
  assert.equal(await phone.locator('.empty').count(), 0)
  assert.match(await phone.textContent('#saveStatus'), /已滿/)
  await phone.tap('[data-slot="2"] .removeSlot')
  assert.match(await phone.textContent('#slotConfirmTitle'), /02/)
  assert.match(await phone.textContent('#slotConfirmStats'), /銀河漫遊/)
  await phone.keyboard.press('Escape')
  assert.equal(await phone.locator('[data-slot="2"] .removeSlot').count(), 1)
  await phone.tap('[data-slot="2"] .removeSlot')
  await phone.tap('#slotDelete')
  assert.equal(await phone.locator('#saveList .empty').count(), 1)
  assert.equal(await phone.evaluate(() => localStorage.getItem('magic-park:vale:2')), null)
  assert.equal(await phone.evaluate(() => localStorage.getItem('magic-park:vale:1')), first)
  await phone.tap('#close')
  await switchJourney(1)
  assert.deepEqual((await journal(phone)).friends, ['lumen'])
  console.log(
    'Starclock Hall, guide, first lesson, three journeys, save, cancel and delete passed.',
  )

  await phone.evaluate(() =>
    localStorage.setItem(
      'magic-park:vale:1',
      JSON.stringify({
        sound: false,
        quality: 'low',
        opened: ['landing', 'lunar'],
        hour: 9,
        position: { x: 66, y: 15, z: 164, yaw: 0, pitch: 0, onGround: true },
        progress: { coins: 20 },
        victories: ['crown'],
        gear: { wand: 'moon' },
      }),
    ),
  )
  await phone.reload()
  await load(phone)
  await phone.tap('#enter')
  await step(phone, 1, true)
  assert.match(await phone.getAttribute('#miniMap', 'aria-label'), /暮燈市集/)
  await phone.tap('#miniMap')
  await visible(phone, 'streetDirectory')
  assert.equal(await phone.locator('#streetDirectory [data-keeper]').count(), 3)
  await phone.tap('#showResidents')
  assert.equal(await phone.locator('#streetDirectory [data-resident]').count(), 3)
  await phone.tap('[data-resident=pip]')
  assert.match(await phone.textContent('#destination'), /皮普/)
  await phone.tap('#showResidents')
  await phone.tap('[data-keeper=owl]')
  assert.match(await phone.textContent('#destination'), /梟爺/)
  await phone.tap('#streetView')
  await visible(phone, 'destinations')
  assert.match(await phone.textContent('#destination'), /暮燈市集/)
  await phone.tap('#streetView')
  await phone.tap('[data-keeper=hare]')
  await phone.tap('#go')
  await step(phone, 1, true)
  assert.match(await phone.textContent('#goal'), /雲母/)
  assert.equal(await phone.textContent('#actionName'), '星光寶石坊')
  await phone.tap('#activate')
  await visible(phone, 'shop')
  assert.equal(await phone.textContent('#marketTitle'), '星光寶石坊')
  await phone.tap('[data-stall=herb]')
  const goods = () =>
    phone.locator('#wares [data-buy]').evaluateAll((rows) => rows.map((row) => row.dataset.buy))
  const sign = phone.locator('#shop .marketSign svg')
  assert.equal(await phone.textContent('#marketTitle'), '茴香藥鋪')
  assert.deepEqual(await goods(), ['tonic', 'elixir', 'dew', 'mint'])
  assert.ok(await sign.isVisible())
  const bottles = await sign.innerHTML()
  await phone.tap('[data-stall=gem]')
  assert.equal(await phone.textContent('#marketTitle'), '星光寶石坊')
  assert.deepEqual(await goods(), ['shard', 'core', 'prism', 'pearl'])
  assert.ok(await sign.isVisible())
  assert.notEqual(await sign.innerHTML(), bottles)
  assert.ok(await phone.locator('[data-buy=shard]').isDisabled())
  await phone.tap('#meetFennel')
  await phone.tap('#nextLine')
  assert.equal(await phone.textContent('#speakerName'), '雲母')
  await step(phone, 1, true)
  assert.match(await phone.innerText('#talkPlace'), /暮燈市集/)
  const askKey = await phone.getAttribute('#marketReplies [data-reply=ask]', 'data-shortcut')
  assert.match(askKey, /^[1-9]$/)
  await phone.keyboard.press(askKey)
  assert.match(await phone.textContent('#words'), /星砂/)
  await phone.tap('#marketReplies [data-reply=back]')
  await phone.tap('#marketReplies [data-reply=favor]')
  assert.equal((await journal(phone)).favors, undefined)
  await phone.tap('#marketReplies [data-reply=take]')
  assert.equal((await journal(phone)).favors.hare, 'open')
  await phone.tap('#marketReplies [data-reply=back]')
  await phone.tap('#marketReplies [data-reply=shop]')
  assert.equal(await phone.textContent('#marketTitle'), '星光寶石坊')
  await phone.tap('#marketBag')
  assert.equal(await phone.getAttribute('#forgeTab', 'aria-pressed'), 'true')
  await phone.tap('#returnMarket')
  assert.deepEqual(await goods(), ['shard', 'core', 'prism', 'pearl'])
  await phone.tap('[data-stall=herb]')
  await phone.tap('[data-good=tonic] .maximum')
  await phone.tap('[data-buy=tonic]')
  assert.ok(await phone.isVisible('#cancelTrade'))
  assert.equal((await journal(phone)).progress.coins, 20)
  await phone.tap('#cancelTrade')
  await phone.tap('[data-buy=tonic]')
  assert.equal((await journal(phone)).progress.coins, 10)
  assert.equal((await journal(phone)).stock.tonic, 1)
  await phone.tap('[data-buy=tonic]')
  assert.equal((await journal(phone)).progress.coins, 0)
  assert.ok((await journal(phone)).places.includes('village'))
  assert.ok(await phone.locator('[data-buy=tonic]').isDisabled())
  await phone.tap('#tradeModes [data-mode=sell]')
  await phone.tap('[data-good=tonic] .more')
  await phone.tap('[data-sell=tonic]')
  assert.equal((await journal(phone)).stock.tonic, 2)
  await phone.tap('[data-sell=tonic]')
  assert.equal((await journal(phone)).progress.coins, 10)
  assert.equal((await journal(phone)).stock.tonic, 0)
  assert.ok(await phone.isDisabled('[data-sell=tonic]'))
  await phone.tap('#meetFennel')
  await phone.tap('#nextLine')
  assert.ok(await phone.isHidden('#accept'))
  await phone.tap('#marketReplies [data-reply=ask]')
  assert.match(await phone.textContent('#accept'), /月瀑/)
  await phone.tap('#close')
  await phone.keyboard.press('Tab')
  assert.equal(await phone.getAttribute('#frost', 'data-short'), '月印')
  await phone.keyboard.press('Numpad3')
  await step(phone, 1, true)
  assert.ok(await phone.isDisabled('#pulse'))
  assert.ok(await phone.isEnabled('#ward'))
  await phone.keyboard.press('q')
  await step(phone, 1, true)
  assert.ok(await phone.locator('#hud.moonveil.protected').count())
  await phone.tap('#openBook')
  assert.match(await phone.textContent('#spells'), /月印.*月蝕.*月華潮汐.*月幕/s)
  await phone.tap('#close')
  await phone.tap('#openBag')
  assert.equal(await phone.locator('#returnMarket').count(), 0)
  await phone.tap('[data-item=oak]')
  await phone.tap('#wear')
  await phone.tap('#close')
  await step(phone)
  assert.equal(await phone.getAttribute('#frost', 'data-short'), '霜凍')
  assert.equal(await phone.getAttribute('#arc', 'title'), '連鎖閃電')
  await phone.tap('#fly')
  await step(phone)
  assert.equal(await phone.getAttribute('#fly', 'data-short'), '降落')
  console.log('Market map, trades, forge, Fennel, pulse, Moonveil, wand swap and broom passed.')

  // Walk onto an unvisited frontier pad. The player can track a second
  // destination, but only the visited one can be used for the return trip.
  await phone.evaluate(() => {
    const key = 'magic-park:vale:1'
    const s = JSON.parse(localStorage.getItem(key))
    s.position = { x: -60, y: 43, z: -275, yaw: 0, pitch: 0.2, onGround: true }
    localStorage.setItem(key, JSON.stringify(s))
  })
  await phone.reload()
  await load(phone)
  await phone.tap('#enter')
  await step(phone, 2, true)
  assert.ok((await journal(phone)).places.includes('spirefall'))
  await phone.tap('#openMap')
  assert.equal(await phone.locator('#destinations .outerSite').count(), 3)
  assert.equal(await phone.locator('#destinations .district').count(), 3)
  assert.equal(await phone.locator('#destinations .lookout').count(), 2)
  assert.equal(await phone.locator('#destinations .skyline').count(), 8)
  assert.equal(await phone.locator('#destinations .postal').count(), 1)
  await phone.locator('#destinations .cloudloom').tap()
  assert.match(await phone.innerText('#destination'), /雲織天塔/)
  assert.equal(await phone.isVisible('#openStars'), false)
  assert.equal(await phone.innerText('#go'), '追蹤')
  assert.equal(await phone.locator('#destinations .aqueduct').count(), 1)
  await phone.locator('#destinations .aqueduct').tap()
  assert.match(await phone.innerText('#destination'), /虹泉水廊/)
  await visible(phone, 'openStars')
  await phone.tap('#openStars')
  assert.equal(await phone.textContent('#signTitle'), '虹泉座')
  assert.equal(await phone.locator('#starGroups button').count(), 8)
  assert.equal(await phone.getAttribute('#starSteps [aria-pressed=true]', 'data-stop'), 'aqueduct')
  assert.match(await phone.innerText('#reading'), /手輪/)
  await phone.tap('#starGroups [data-sign=ori]')
  assert.equal(await phone.locator('#starSteps button').count(), 5)
  await phone.tap('#starSteps [data-stop=rookery]')
  assert.match(await phone.innerText('#reading'), /鳳凰/)
  await phone.tap('#starBack')
  assert.equal(await phone.isVisible('#starJournal'), false)
  assert.match(await phone.innerText('#destination'), /虹泉水廊/)
  assert.match(await phone.innerText('#destination'), /沿路/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  assert.equal(await phone.isVisible('#walkRoute'), false)
  await visible(phone, 'go')
  for (const state of ['true', 'false']) {
    await phone.tap('#zoomChart')
    assert.equal(await phone.getAttribute('#zoomChart', 'aria-pressed'), state)
    assert.match(await phone.innerText('#destination'), /虹泉水廊/)
  }
  await phone.locator('#destinations .moonsail').tap()
  assert.match(await phone.innerText('#destination'), /月帆天文台/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await visible(phone, 'go')
  await phone.locator('#destinations .orchard').tap()
  assert.match(await phone.innerText('#destination'), /琥珀果園/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await visible(phone, 'go')
  assert.equal(await phone.locator('#destinations .wetland').count(), 1)
  await phone.locator('#destinations .wetland').tap()
  assert.match(await phone.innerText('#destination'), /霧鈴澤/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await visible(phone, 'go')
  await phone.locator('#destinations .skyline').last().tap()
  assert.match(await phone.innerText('#destination'), /霜蝶迴廊/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await visible(phone, 'go')
  await phone.locator('#destinations .skyline').nth(6).tap()
  assert.match(await phone.innerText('#destination'), /蓮燈水庭/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await visible(phone, 'go')
  await phone.locator('#destinations .skyline').nth(5).tap()
  assert.match(await phone.innerText('#destination'), /曦瀑天階/)
  await visible(phone, 'go')
  const lastRow = await phone
    .locator('#destinations .skyline')
    .evaluateAll((buttons) => buttons.slice(3, 6).map((b) => b.getBoundingClientRect().top))
  assert.equal(new Set(lastRow).size, 1)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await phone.locator('#destinations .skyline').nth(4).tap()
  assert.match(await phone.innerText('#destination'), /星鯨灣/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await phone.locator('#destinations .skyline').nth(3).tap()
  assert.match(await phone.innerText('#destination'), /靜鈴修院/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await phone.locator('#destinations .skyline').nth(2).tap()
  assert.match(await phone.innerText('#destination'), /月華樹庭/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await phone.locator('#destinations .lookout').last().tap()
  assert.match(await phone.innerText('#destination'), /琉光花房/)
  assert.equal(await phone.innerText('#go'), '追蹤')
  await visible(phone, 'go')
  await phone.locator('#destinations .outerSite').nth(2).tap()
  assert.equal(await phone.innerText('#go'), '追蹤')
  const box = await phone.locator('#chart').boundingBox()
  await phone.touchscreen.tap(
    box.x + box.width * (0.5 - 60 / (2 * (radius + 14))),
    box.y + box.height * (0.5 - 285 / (2 * (radius + 14))),
  )
  assert.match(await phone.innerText('#destination'), /霜岩巨像/)
  assert.equal(await phone.innerText('#go'), '傳送')
  await phone.tap('#go')
  await arrive(phone)
  await step(phone, 1, true)
  assert.equal((await journal(phone)).position.z, -280.5)
  console.log('Frontier landing, discovery, atlas hit testing and return travel passed.')

  // Finish a partially restored water court in the production WebGL bundle.
  await phone.evaluate(() => {
    localStorage.setItem('magic-park:vale:1', JSON.stringify({
      quality: 'low', zh: true, sound: false, lesson: 99, lessonPlan: 2,
      places: ['aqueduct'], sluices: 5, progress: { coins: 11 },
      position: { x: -1570, y: 76, z: 40.82, yaw: 0, pitch: 0.2, onGround: true },
    }))
  })
  await phone.reload()
  await load(phone)
  await phone.tap('#enter')
  await step(phone, 3, true)
  assert.equal(await phone.innerText('#actionName'), '開啟天青閘')
  await phone.tap('#activate')
  await step(phone, 12, true)
  const springs = await journal(phone)
  assert.equal(springs.sluices, 7)
  assert.equal(springs.progress.coins, 32)
  await phone.tap('#openMap')
  assert.match(await phone.innerText('#destination'), /虹泉水廊.*引水 3\/3/)
  assert.equal(await phone.isVisible('#walkRoute'), false)
  await phone.tap('#close')
  console.log('Prism Aqueduct, last sluice, reward and saved map status passed.')

  // The in-world instrument must release hotkeys on completion and must
  // stay operable on the same portrait controls used for movement.
  await phone.evaluate(() => {
    const key = 'magic-park:vale:1'
    localStorage.setItem(
      key,
      JSON.stringify({
        quality: 'low',
        zh: true,
        sound: false,
        places: ['mirror'],
        progress: { shard: 3 },
        position: { x: -327, y: 52, z: 504, pitch: 0.13, yaw: 0, onGround: true },
      }),
    )
  })
  await phone.setViewportSize({ width: 390, height: 844 })
  await phone.reload()
  await load(phone)
  await phone.tap('#enter')
  await step(phone, 3, true)
  assert.equal(await phone.innerText('#actionName'), '演奏管風琴')
  assert.ok(await phone.isHidden('#lesson'), 'The bridge tutorial must not cover the organ')
  await phone.tap('#activate')
  await step(phone)
  await visible(phone, 'reed1')
  await phone.tap('#reed1')
  await step(phone)
  assert.match(await phone.innerText('#reedTitle'), /再試/)
  for (const key of [3, 1, 2, 3, 2]) {
    await phone.tap('#reed' + key)
    await step(phone)
  }
  assert.ok(await phone.isHidden('#reedScore'))
  assert.equal((await journal(phone)).halls.songhall, 2)
  assert.equal((await journal(phone)).progress.shard, 5)
  await visible(phone, 'nova')
  await phone.tap('#nova')
  await step(phone, 1, true)
  assert.ok(await phone.isDisabled('#nova'))
  console.log('Walk-in instrument, wrong note, reward and return to casting passed.')
  // Stride through the doors without a second interact key, then sleep.
  const inHall = () => phone.locator('#hud').evaluate((n) => n.classList.contains('indoors'))
  async function resumeAt(position) {
    await phone.evaluate((position) => {
      const key = 'magic-park:vale:1'
      const s = JSON.parse(localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          ...s,
          hour: 17.992,
          position: { pitch: 0.08, yaw: 0, onGround: true, ...position },
        }),
      )
    }, position)
    await phone.reload()
    await load(phone)
    await phone.tap('#enter')
    await step(phone, 2, true)
  }
  await resumeAt({ x: 0, z: -92, y: 8 })
  assert.equal(await inHall(), false)
  await phone.keyboard.down('w')
  await step(phone, 14, true)
  await phone.keyboard.up('w')
  assert.equal(await inHall(), true)
  assert.match(await phone.textContent('#valeTime'), /^18:/)
  await phone.keyboard.down('s')
  await step(phone, 14, true)
  await phone.keyboard.up('s')
  assert.equal(await inHall(), false)
  await resumeAt({ x: 5.3, z: 14.58, y: 0, court: true, yaw: Math.PI / 2 })
  assert.match(await phone.textContent('#actionName'), /一覺到天亮/)
  await phone.tap('#activate')
  await visible(phone, 'accept')
  await phone.tap('#accept')
  await step(phone, 2, true)
  assert.equal(await phone.textContent('#valeTime'), '06:00')
  assert.equal((await journal(phone)).hour, 6)
  console.log('Automatic doors, active journey time and rest until dawn passed.')
  // A pre-fieldwork save can meet the camp warden, ask about local wildlife
  // and track her request without changing the market's existing favors.
  await resumeAt({ x: -63.1, y: 43, z: -280.6 })
  const beforeStudy = await journal(phone)
  assert.equal(beforeStudy.fieldwork, undefined)
  await phone.tap('#activate')
  if (await phone.isVisible('#nextLine')) await phone.tap('#nextLine')
  assert.equal(await phone.textContent('#speakerName'), '雪芮')
  await phone.tap('#marketReplies [data-reply=ask]')
  assert.match(await phone.innerText('#marketReplies'), /霜穗兔.*極光隼/s)
  await phone.tap('#marketReplies [data-reply=back]')
  await phone.tap('#marketReplies [data-reply=favor]')
  await phone.tap('#marketReplies [data-reply=take]')
  await phone.tap('#accept')
  assert.equal((await journal(phone)).fieldwork.spirefall, 1)
  assert.deepEqual((await journal(phone)).favors, beforeStudy.favors)
  await resumeAt({ x: -62.9, y: 43, z: -287.8, pitch: -0.43 })
  assert.match(await phone.textContent('#actionName'), /放上雪地苜蓿/)
  await phone.tap('#activate')
  assert.equal((await journal(phone)).fieldwork.spirefall, 2)
  console.log('Touch fieldwork, species schedules and the restored clover bed passed.')

  // The mill is an unmarked stop. The spool must survive a reload before
  // discovery of the tower, without being replaced by a travel unlock.
  await resumeAt({ x: 1530, y: 77, z: 228.8 })
  assert.equal(await phone.textContent('#actionName'), '拾起緋紅線軸')
  await phone.tap('#activate')
  await step(phone, 3, true)
  assert.equal((await journal(phone)).windweave, 2)
  await resumeAt({ x: 1975, y: 98, z: 181.5 })
  await step(phone, 3, true)
  assert.equal(await phone.textContent('#actionName'), '敲響西鈴')
  await phone.tap('#activate')
  await step(phone, 4, true)
  assert.equal((await journal(phone)).windweave, 2)
  assert.ok((await journal(phone)).places.includes('cloudloom'))
  console.log('Unmarked silk mill, saved spool, Cloudloom discovery and touch wind bell passed.')

  // An explorer can visit the abbey before ever speaking to Lyra.
  await resumeAt({ x: 32, z: -821, y: 81, pitch: 0.42 })
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#actionName'), /敲響修院之鐘/)
  await phone.tap('#activate')
  await step(phone, 3, true)
  const earlyBell = await journal(phone)
  assert.ok(earlyBell.signals.includes('carillon'))
  assert.ok(earlyBell.places.includes('carillon'))
  assert.equal(earlyBell.chronicle, undefined)
  console.log('Typed conversation, separate journeys and early Hushbell discovery passed.')
  await resumeAt({ x: 58, z: 1124, y: 46 })
  await phone.tap('#openMap')
  await phone.tap('#atlasSites')
  await phone.tap('#openStars')
  assert.equal(await phone.textContent('#signTitle'), '青蓮座')
  await phone.tap('#starGuide')
  await step(phone, 3, true)
  assert.match(await phone.textContent('#goal'), /蓮燈水庭.*\d+ m/)
  assert.equal(await phone.innerText('#chimeHint'), '放飛祈願燈')
  await phone.tap('#openMap')
  await phone.tap('#openStars')
  await phone.tap('#starMeet')
  await step(phone, 3, true)
  assert.match(await phone.textContent('#goal'), /蓮舟.*\d+ m/)
  assert.equal(await phone.isVisible('#needle'), true)
  await resumeAt({ x: 58, z: 1111, y: 46, pitch: 0.2 })
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#actionName'), /放飛祈願燈/)
  await phone.tap('#activate')
  await step(phone, 3, true)
  assert.ok((await journal(phone)).signals.includes('lotusmere'))
  console.log('Lotusmere discovery and wish lanterns passed.')
  await resumeAt({ x: -770, z: -980, y: 87, pitch: 0.19 })
  assert.equal((await journal(phone)).wings, 1)
  assert.match(await phone.textContent('#chimeHint'), /翼印.*1\/2/)
  assert.equal(await phone.isVisible('#activate'), false)
  await phone.keyboard.down('w')
  await step(phone, 22, true)
  await phone.keyboard.up('w')
  await step(phone, 2)
  assert.equal((await journal(phone)).wings, 3)
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#actionName'), /喚醒極光霜蝶/)
  await phone.tap('#activate')
  await step(phone, 3, true)
  const cloister = await journal(phone)
  assert.ok(cloister.places.includes('frostveil') && cloister.signals.includes('frostveil'))
  assert.equal(cloister.wings, undefined)
  assert.equal(await phone.isVisible('#activate'), false)
  console.log('Frostveil wing trail, touch awakening and saved signal passed.')
  await resumeAt({ x: 982, z: 33, y: 62, pitch: 0.25 })
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#actionName'), /喚醒日輪/)
  await phone.tap('#activate')
  await step(phone, 3, true)
  const awakened = await journal(phone)
  assert.ok(awakened.signals.includes('sunfall'))
  assert.ok(awakened.places.includes('sunfall'))
  console.log('Sunfall discovery and sun wheel activation passed.')
  await resumeAt({ x: -1170, z: 1002, y: 55, pitch: 0 })
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#actionName'), /蘆哨/)
  await phone.tap('#activate')
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'listening')
  // Read the visible cues, including two consecutive calls from one bank.
  const sequence = await phone.evaluate(() => {
    const root = document.getElementById('fenWatch')
    const heard = []
    for (let i = 0; i < 110 && root.dataset.phase !== 'reply'; i++) {
      window.draw(1)
      const note = root.querySelector('button.singing')
      if (note) heard[root.querySelectorAll('li.done').length] = note.dataset.bank
    }
    return heard
  })
  assert.equal(sequence.length, 3)
  for (const side of sequence) await phone.tap('#fenWatch [data-bank="' + side + '"]')
  assert.equal(await phone.getAttribute('#fenWatch', 'data-phase'), 'complete')
  assert.equal((await journal(phone)).fen, 'heard')
  await phone.tap('#fenWatch .fenExit')
  await step(phone, 2, true)
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'play')
  console.log('Mistbell whistle, silent cues, touch response and saved encounter passed.')
  await resumeAt({ x: -668, z: 622, y: 78, pitch: 0.24 })
  await visible(phone, 'activate')
  assert.match(await phone.textContent('#actionName'), /呼喚星鯨/)
  await phone.tap('#activate')
  await step(phone, 2, true)
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'song')
  await visible(phone, 'bayKeys')
  await visible(phone, 'bayExit')
  for (const note of '12323132') await phone.tap('#bayKeys [data-tone="' + note + '"]')
  await step(phone, 2, true)
  assert.equal(await phone.getAttribute('#whaleDesk', 'data-verse'), 'heard')
  assert.ok((await journal(phone)).signals.includes('starbay'))
  await phone.tap('#bayExit')
  await step(phone, 2, true)
  assert.equal(await phone.getAttribute('body', 'data-mode'), 'play')
  assert.equal(await phone.locator('#whaleDesk').count(), 0)
  const original = await phone.evaluate(() => JSON.stringify(localStorage))
  await phone.goto(new URL('starwhale.html?lang=en&song=31223', url).href)
  await step(phone, 3)
  assert.equal(await phone.innerText('#whaleDesk h1'), 'Starwhale Bay')
  await visible(phone, 'bayKeys')
  for (const note of '31223') await phone.keyboard.press(note)
  assert.equal(await phone.getAttribute('#whaleDesk', 'data-verse'), 'heard')
  await phone.tap('#bayWrite')
  for (const note of '22313') await phone.keyboard.press(note)
  await step(phone, 2)
  await visible(phone, 'bayCopy')
  assert.equal(await phone.evaluate(() => JSON.stringify(localStorage)), original)
  console.log('Starwhale Bay, an English melody link and independent saves passed.')
  await phone.goto(new URL('spirits.html?lang=zh', url).href)
  for (const n of [0, 0, 1]) await phone.locator('#choices button').nth(n).tap()
  await phone.waitForURL('**/spirit-lumen-zh.html')
  assert.equal(await phone.textContent('#name'), '流光')
  await phone.locator('#portrait').evaluate((img) => img.decode())
  await visible(phone, 'play')
  await phone.tap('#language')
  await phone.waitForURL('**/spirit-lumen.html')
  assert.equal(await phone.textContent('#name'), 'Lumen')
  assert.equal(await phone.evaluate(() => JSON.stringify(localStorage)), original)
  console.log('Paper boat, bilingual spirit card and unmodified save slots passed.')
  await phone.close()
  console.log('Portrait, Chinese UI, saved seals, fast travel and landscape passed.')
}

try {
  if (route !== 'touch') await desktopJourney()
  if (route !== 'desktop') await touchJourney()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  local?.server.close()
}
