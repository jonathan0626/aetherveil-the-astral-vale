import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { serve } from './serve.mjs'
import { createFlight } from '../src/flight/index.js'

// An optional deployed URL runs the same read-only journey on the Pages site.
const local = process.env.DEMO_URL ? null : await serve()
const url = local?.url ?? process.env.DEMO_URL
const classic = new URL('starflight.html',url).href
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-background-networking',
  ],
})
const errors = []
async function open(width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    locale: touch ? 'zh-TW' : 'en-US',
    hasTouch: touch,
  })
  page.setDefaultTimeout(20000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) errors.push(r.url())
  })
  page.on('request', (req) => {
    if (!req.url().startsWith(url)) errors.push('Unexpected request ' + req.url())
  })
  await page.goto(classic, { waitUntil: 'load' })
  await page.waitForSelector('body[data-view=home]')
  await page.evaluate(() => document.fonts.ready)
  return page
}
async function tap(page, id) {
  const button = page.locator('#' + id)
  await button.waitFor({ state: 'visible' })
  await button.click()
}
async function inspect(page) {
  const valid = await page.evaluate(() => {
    const rect = (el) => el.getBoundingClientRect()
    const controls = [...document.querySelectorAll('button')].filter(
      (el) => el.offsetWidth > 0 && !el.closest('dialog'),
    )
    return controls
      .filter((el) => {
        const b = rect(el)
        return (
          b.x < 0 ||
          b.y < 0 ||
          b.right > innerWidth + 1 ||
          b.bottom > innerHeight + 1 ||
          !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
        )
      })
      .map((el) => el.id)
  })
  assert.deepEqual(valid, [])
}
try {
  const desktop = await open(1050, 690)
  await inspect(desktop)
  assert.equal(await desktop.locator('#course-name').innerText(), 'Crescent Circuit')
  await tap(desktop, 'help')
  await tap(desktop, 'dialog-go')
  await tap(desktop, 'theme')
  await tap(desktop, 'sound')
  await tap(desktop, 'next')
  assert.match(await desktop.locator('#course-name').innerText(), /Fountain/)
  await tap(desktop, 'start')
  await desktop.keyboard.press('Space')
  assert.equal(await desktop.locator('#timer span').innerText(), '00:00.00')
  await desktop.keyboard.down('ArrowRight')
  await desktop.waitForFunction(
    () => !document.querySelector('#timer span').textContent.endsWith('00:00.00'),
  )
  await desktop.keyboard.up('ArrowRight')
  await desktop.keyboard.press('Escape')
  await desktop.waitForSelector('body[data-view=pause]')
  await desktop.setViewportSize({ width: 920, height: 580 })
  assert.equal(await desktop.locator('#modal').isVisible(), true)
  await tap(desktop, 'modal .switches button[data-key=theme]')
  const quality = (v) => 'modal [data-quality="' + v + '"]'
  const selected = async (page, v) =>
    assert.equal(await page.locator('#' + quality(v)).getAttribute('aria-pressed'), 'true')
  await selected(desktop, 'auto')
  const buffer = () => desktop.locator('#scene').evaluate((c) => c.width)
  await tap(desktop, quality('detail'))
  const full = await buffer()
  await tap(desktop, quality('smooth'))
  assert.ok((await buffer()) < full)
  await selected(desktop, 'smooth')
  const frozen = await desktop.locator('#timer').innerText()
  await desktop.waitForTimeout(225)
  assert.equal(await desktop.locator('#timer').innerText(), frozen)
  await tap(desktop, 'dialog-resume')
  await tap(desktop, 'pause')
  await tap(desktop, 'dialog-return')
  await desktop.reload()
  await tap(desktop, 'free')
  await tap(desktop, 'pause')
  await selected(desktop, 'smooth')
  await desktop.close()

  const mobile = await open(390, 844, true)
  await inspect(mobile)
  assert.equal(await mobile.locator('#start').innerText(), '開始競速')
  await tap(mobile, 'lang')
  await mobile.reload()
  await mobile.waitForSelector('body[data-view=home]')
  assert.equal(await mobile.locator('#start').innerText(), 'Start race')
  await tap(mobile, 'free')
  await inspect(mobile)
  await tap(mobile, 'action')
  await mobile.waitForSelector('#action[data-mode=takeoff]')
  await mobile.waitForFunction(() =>
    document.querySelector('#tip').textContent.startsWith('Landed'),
  )
  await tap(mobile, 'action')
  await mobile.waitForSelector('#action[data-mode=land]')
  await mobile.waitForFunction(() => document.querySelector('#tip').textContent === '')
  // Use two genuine touch points to steer and accelerate at once.
  const client = await mobile.context().newCDPSession(mobile)
  const finger = async (id, selector) => {
    const b = await mobile.locator(selector).boundingBox()
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id }
  }
  const drag = await finger(0, '#stick'),
    boost = await finger(1, '#boost')
  const dispatch = (type, ...touchPoints) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await dispatch('touchStart', drag)
  await dispatch('touchStart', drag, boost)
  await dispatch('touchMove', { ...drag, y: drag.y - 40 }, boost)
  await mobile.waitForFunction(
    () =>
      document.querySelector('#boost').classList.contains('pressed') &&
      document.querySelector('#stick').classList.contains('drag'),
  )
  await dispatch('touchEnd')
  await mobile.waitForFunction(() => !document.querySelector('.pressed,.drag'))
  await tap(mobile, 'pause')
  await tap(mobile, quality('detail'))
  await mobile.setViewportSize({ width: 844, height: 390 })
  await selected(mobile, 'detail')
  await tap(mobile, 'dialog-return')
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [768, 1024],
    [1152, 740],
  ]) {
    await mobile.setViewportSize({ width, height })
    await inspect(mobile)
  }
  await tap(mobile, 'help')
  await mobile.evaluate(() =>
    document
      .getElementById('scene')
      .dispatchEvent(new Event('webglcontextlost', { cancelable: true })),
  )
  await mobile.waitForSelector('#reload')
  assert.equal(await mobile.locator('dialog').isVisible(), false)
  await mobile.close()
  console.log('Desktop, touch, resize, localization, settings, landing and pause passed.')

  // Drive an actual production race with keyboard events on a reproducible frame clock.
  const context = await browser.newContext({
    viewport: { width: 640, height: 480 },
    locale: 'en-US',
  })
  const race = await context.newPage()
  race.on('pageerror', (e) => errors.push(String(e)))
  await race.addInitScript(() => {
    const queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    let t = 0
    window.stepFrame = (dt) => {
      t += dt
      queue.splice(0).forEach((fn) => fn(t))
    }
  })
  await race.goto(classic)
  function planFlight(id, count) {
    const plan = createFlight(id)
    const keys = []
    while (plan.index < count && keys.length < 80) {
      const dx = plan.target.x - plan.x,
        dz = plan.target.z - plan.z,
        d = Math.hypot(dx, dz) || 1
      const x = Math.round(dx / d),
        z = Math.round(dz / d)
      keys.push([x, z])
      plan.step(0.25, { x, z, boost: true })
    }
    assert.equal(plan.index, count)
    return keys
  }
  const keys = planFlight('orbit', 5)
  const playLap = (delay, sequence = keys, start = 'start') =>
    race.evaluate(
      ({ sequence, delay, start }) => {
        document.getElementById(start).click()
        window.stepFrame(0)
        const fire = (code, down) =>
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
        if (delay) {
          fire('KeyE', true)
          window.stepFrame(delay)
          fire('KeyE', false)
        }
        const hints = []
        fire('ShiftLeft', true)
        for (const [x, z] of sequence) {
          fire('KeyW', z < 0)
          fire('KeyS', z > 0)
          fire('KeyA', x < 0)
          fire('KeyD', x > 0)
          window.stepFrame(250)
          hints.push(document.getElementById('tip').textContent)
        }
        if (start === 'free') return document.getElementById('progress').textContent
        document.querySelector('.splits summary').click()
        const rows = Array.from(document.querySelectorAll('.splits tbody tr'), (r) =>
          [...r.cells].map((c) => c.textContent),
        )
        return {
          hints,
          rows,
          state: document.body.dataset.view,
          text: document.getElementById('details').innerText,
        }
      },
      { sequence, delay, start },
    )
  // A title screen opened before the first lap should see the result without a reload.
  const other = await context.newPage()
  other.on('pageerror', (e) => errors.push(String(e)))
  await other.goto(classic)
  await other.waitForSelector('body[data-view=home]')
  await race.bringToFront()
  const outcome = await playLap(0)
  assert.equal(outcome.state, 'finish')
  assert.match(outcome.text, /Gold/)
  assert.equal(outcome.rows.length, 5)
  assert.equal(outcome.rows.at(-1)[1], await race.locator('#timer span').innerText())
  await other.waitForFunction(
    (time) => document.getElementById('best').textContent.includes(time),
    outcome.rows.at(-1)[1],
    { polling: 100 },
  )
  await other.evaluate(() => document.getElementById('theme').click())
  await other.close()
  await race.reload()
  const oldBest = await race.locator('#best').innerText()
  assert.match(oldBest, /Best/)
  await race.setViewportSize({ width: 320, height: 568 })
  const retry = await playLap(150)
  assert.equal(retry.state, 'finish')
  assert.ok(retry.hints.some((s) => s.includes('behind')))
  assert.equal(retry.rows.at(-1)[2], '+0.15s')
  for (const [width, height] of [
    [320, 568],
    [844, 390],
  ]) {
    await race.setViewportSize({ width, height })
    assert.ok(
      await race
        .locator('#modal')
        .evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight),
      'Five-ring comparison at ' + width + 'x' + height,
    )
  }
  await race.reload()
  assert.equal(await race.locator('#best').innerText(), oldBest)
  console.log('Two races, ring splits, mobile comparison and cross-tab record passed.')
  const click = (id) => race.evaluate((id) => document.getElementById(id).click(), id)
  assert.match(await playLap(0, planFlight('free', 4), 'free'), /4 \/ 12 stars/)
  await race.reload()
  assert.equal(await race.locator('#explored').innerText(), '4/12')
  await click('free')
  assert.match(await race.locator('#progress').innerText(), /4 \/ 12 stars/)
  await click('pause')
  await click('dialog-map')
  const map = race.locator('.hunt-map > svg')
  assert.equal(await map.locator('.found').count(), 4)
  assert.equal(await map.locator('.star').count(), 7)
  assert.equal(await map.locator('.next').count(), 1)
  assert.match(await map.getAttribute('aria-label'), /Next star/)
  await race.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[320, 568], [390, 844], [568, 320], [844, 390]]) {
    await race.setViewportSize({ width, height })
    assert.ok(
      await race.locator('#modal').evaluate(
        (e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight,
      ),
      'Star map at ' + width + 'x' + height,
    )
  }
  await race.keyboard.press('Escape')
  await race.waitForSelector('#dialog-repeat', { state: 'attached' })
  await click('dialog-repeat')
  await click('dialog-back')
  await click('dialog-return')
  assert.equal(await race.locator('#explored').innerText(), '4/12')
  await click('lang')
  await click('free')
  await click('pause')
  await click('dialog-map')
  assert.match(await map.getAttribute('aria-label'), /下一顆星/)
  await click('dialog-back')
  await click('dialog-repeat')
  await click('dialog-repeat')
  assert.match(await race.locator('#progress').innerText(), /^0 \/ 12/)
  await race.reload()
  assert.equal(await race.locator('#explored').innerText(), '')
  await click('lang')
  assert.equal(await race.locator('#best').innerText(), oldBest)
  console.log('Star pickups, reload, bilingual maps and confirmed restart passed.')
  await context.close()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  local?.server.close()
}
