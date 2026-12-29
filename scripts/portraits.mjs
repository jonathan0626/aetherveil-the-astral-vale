// Rebuild the bestiary portraits with `node scripts/portraits.mjs` after
// installing Playwright's Chromium. These are offline renders, never part
// of the game's initial load or a running WebGL scene.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const output = new URL('../src/realm/portraits/', import.meta.url)
const bundle = await build({
  stdin: {
    contents: `
      import * as T from 'three'
      import { wardens } from './battle-wardens.js'
      import { gates } from './valley.js'
      import { createWildlife } from './wildlife.js'
      window.models = { T, wardens, gates, createWildlife }
    `,
    resolveDir: fileURLToPath(new URL('../src/realm/', import.meta.url)),
  },
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('console', (message) => {
    if (message.type() === 'error') console.error(message.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const portraits = await page.evaluate(render)
  await mkdir(output, { recursive: true })
  for (const [id, data] of Object.entries(portraits)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue
    await writeFile(new URL(id + '.webp', output), Buffer.from(data, 'base64'))
  }
  console.log(Object.keys(portraits).length + ' portraits rendered.')
} finally {
  await browser.close()
}

function render() {
  const { T, wardens, gates, createWildlife } = window.models
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  const camera = new T.PerspectiveCamera(26, 600 / 432, 0.1, 100)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  const gl = renderer.getContext()
  const canvas = document.createElement('canvas')
  canvas.width = 600
  canvas.height = 432
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const plates = {}
  const light = (color, intensity, x, y, z) => {
    const lamp = new T.DirectionalLight(color, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  light(0xffeed7, 2.8, -2.3, 3, 3)
  light(0x8cc7ff, 5.1, 2.2, 2, -3)
  light(0xffcc96, 1.23, 2.3, -0.2, 1)
  scene.add(new T.HemisphereLight(0xeff5ff, 0xd4bda5, 1.13))

  // Measure the real silhouette, including the shader-driven wing beat,
  // before supersampling. The projection changes, the pose does not.
  const pixels = new Uint8Array(600 * 432 * 4)
  function expose(id, distance, elevation, roll = 0) {
    camera.position.set(0, distance * Math.sin(elevation), distance * Math.cos(elevation))
    camera.lookAt(0, 0, 0)
    camera.rotateZ(roll)
    camera.clearViewOffset()
    renderer.setSize(600, 432)
    renderer.render(scene, camera)
    gl.readPixels(0, 0, 600, 432, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let left = 600,
      right = -1,
      top = 432,
      bottom = -1
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 16) continue
      const x = (i / 4) % 600
      const y = 431 - Math.floor(i / 2400)
      left = Math.min(x, left)
      top = Math.min(y, top)
      right = Math.max(x, right)
      bottom = Math.max(y, bottom)
    }
    if (left === 0 || right === 599 || top === 0 || bottom === 431 || right <= left) {
      throw Error('Empty or clipped portrait: ' + id)
    }
    const scale = Math.max((right - left + 1) / 552, (bottom - top + 1) / 396)
    const w = 600 * scale,
      h = 432 * scale
    camera.setViewOffset(600, 432, (left + right + 1 - w) / 2, (top + bottom + 1 - h) / 2, w, h)
    renderer.setSize(1200, 864)
    renderer.render(scene, camera)
    ctx.clearRect(0, 0, 600, 432)
    ctx.drawImage(renderer.domElement, 0, 0, 600, 432)
    const encoded = canvas.toDataURL('image/webp', 0.95)
    if (!encoded.startsWith('data:image/webp;base64,')) throw Error('WebP encoder unavailable')
    plates[id] = encoded.split(',')[1]
  }

  // Sample a different heading, wing phase, elevation and bank for each rank.
  // The bow of a sweeping ray and the full length of a leaping wolf read best
  // from opposite angles.
  const airborne = {
    warden: {
      mirror: [0.25, 2.08, 0.02, 0.1],
      briar: [-1.05, 1.46, 0.08, -0.05],
      ember: [0.18, 2.86, 0.03, 0.09],
      frost: [0.04, 2.17, 0.21, 0.01],
      storm: [-0.59, 1.15, 0.07, -0.17],
      gale: [-0.36, 1.52, 0.19, -0.12],
      crown: [0.21, 0.96, 0.13, 0.12],
    },
    boss: {
      mirror: [-0.16, 2.05, 0.02, -0.1],
      briar: [0.34, 2.31, 0.04, 0.01],
      ember: [-0.36, 2.75, 0.07, -0.08],
      frost: [-1.22, 0.68, 0.02, -0.02],
      storm: [0.11, 2.56, 0.04, 0.09],
      gale: [0.19, 2.26, 0.18, 0.07],
      crown: [-0.1, 2.03, -0.04, -0.08],
    },
  }
  for (const [rank, poses] of Object.entries(airborne)) {
    const boss = rank === 'boss'
    const group = new T.Group()
    scene.add(group)
    const draw = wardens(group, false, boss)
    const player = { x: 0, z: 10, y: -1.6 }
    for (const gate of gates) {
      const [yaw, phase, elevation, roll] = poses[gate.id]
      const enemy = { gate, x: 0, y: 0, z: 0, alive: true, boss, charge: 0, frozen: 0, hit: 0 }
      group.rotation.y = yaw
      // Restart the shared simulation clock before sampling this phase.
      draw(0, { enemies: [] }, player)
      draw(phase, { enemies: [enemy] }, player)
      expose(rank + '-' + gate.id, boss ? 30 : 19, elevation, roll)
    }
    if (!boss) {
      // The level bridge makes a neutral floor for the foot-placement shader.
      const ground = {
        // heading, eye height angle, stride phase, speed, lunge, charge
        briar: [0.77, 0.12, 1.43, 2, 0, 0],
        ember: [-0.69, 0.08, 1.84, 3.9, 0.34, 0],
        frost: [0.61, 0.05, 1.48, 3, 0.1, 0],
        storm: [-0.72, 0.08, 1.62, 2.3, 0, 0],
        crown: [0.65, 0.12, 2.54, 2.7, 0.45, 0],
        colossus: [-0.42, 0.08, 2.43, 2, 0, 0],
        scarab: [0.59, 0.31, 1.11, 2, 0.36, 0],
        scorpion: [-0.62, 0.32, 1.13, 1, 0, 0],
        plume: [-0.79, 0.12, 1.36, 1.6, 0, 0.43],
        pangolin: [0.95, 0.24, 2.34, 2.5, 0, 0],
      }
      group.rotation.y = 0
      const wildlife = createWildlife()
      for (const [id, [yaw, elevation, stride, speed, lunge, charge]] of Object.entries(ground)) {
        const e = wildlife.find((animal) => animal.species === id)
        Object.assign(e, { x: 0, z: 78, floor: 5, yaw, stride, speed, lunge, charge })
        draw(2.14, { enemies: [], wildlife: [e] }, { x: 0, z: 82, y: 6 })
        group.getObjectByName('Paw shadows').visible = false
        group.position.set(0, -5 - (e.kind.height ?? 1.05), -78)
        expose('ground-' + id, 13, elevation)
      }
    }
    scene.remove(group)
  }
  return plates
}
