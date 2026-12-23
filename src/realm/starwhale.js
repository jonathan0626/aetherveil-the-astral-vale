import * as T from 'three'
import { createAudio } from '../audio.js'
import { firmament } from './sky.js'
import { gleam } from './sanctuaries.js'
import { starbay } from './starbay.js'
import { lookout } from './bay-score.js'
import { whaleDesk } from './whale-desk.js'

// No journey or inventory imports. Everything needed to play a friend's
// melody travels in the URL, even with browser storage disabled.
const params = new URLSearchParams(location.search)
const zh = params.has('lang') ? params.get('lang') === 'zh' : navigator.language.startsWith('zh')
document.documentElement.lang = zh ? 'zh-Hant' : 'en'
if (zh) document.title = '星鯨灣 · AETHERVEIL'
const audio = createAudio()
audio.pause(true)
let night = true
const desk = whaleDesk({
  zh,
  audio,
  sound: true,
  received: params.get('song'),
  onCall: () => true,
  sky: () => night,
  toggleSky: () => {
    night = !night
  },
})
const canvas = document.getElementById('bayCanvas')
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
function theatre(context) {
  const low = matchMedia('(pointer:coarse)').matches
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  const camera = new T.PerspectiveCamera(64, 1, 0.1, 1500)
  const scene = new T.Scene()
  const sky = firmament(scene)
  const bay = starbay({ x: 0, y: 0, z: 0, en: 'Starwhale Bay' }, low, null, gleam())
  const ambient = new T.HemisphereLight(0xc6dbff, 0x91889b)
  const key = new T.DirectionalLight(0xffecd8, 2.3)
  const rim = new T.DirectionalLight(0x82ebff, 0.72)
  key.position.set(-256, 160, 110)
  rim.position.set(34, 27, -81)
  scene.add(ambient, key, rim, bay.group)
  let dusk = 1
  let width = 0,
    height = 0
  return (time, dt, tone) => {
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth
      height = innerHeight
      const dpr = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt((low ? 950000 : 2450000) / (width * height)),
      )
      renderer.setSize(width * dpr, height * dpr, false)
      camera.aspect = width / height
      camera.fov = lookout(camera.aspect, time, motion).fov
      camera.updateProjectionMatrix()
    }
    const v = lookout(camera.aspect, time, motion)
    camera.position.set(v.x, v.y, v.z)
    camera.rotation.set(v.pitch, -v.yaw, 0, 'YXZ')
    dusk = motion ? T.MathUtils.damp(dusk, Number(night), 3.8, dt) : Number(night)
    ambient.intensity = 1.68 - 0.86 * dusk
    key.intensity = 3.2 - 1.85 * dusk
    sky(time, dusk, true, 9 + 12 * dusk)
    bay.update(time, camera.position, dusk, desk.called, tone)
    renderer.render(scene, camera)
  }
}
const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
const render = context && theatre(context)
if (!render) {
  const photo = new Image()
  photo.src = './starwhale.jpg'
  photo.id = canvas.id
  photo.alt = ''
  canvas.replaceWith(photo)
  document.getElementById('bayLight').hidden = true
}
let last = 0,
  elapsed = 0
function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden || now - last < 1000 / 30 - 1) return
  const dt = Math.min((now - last) / 1000, 0.14)
  last = now
  elapsed += dt
  const tone = desk.update(dt)
  render?.(elapsed, dt, tone)
}
requestAnimationFrame(frame)
