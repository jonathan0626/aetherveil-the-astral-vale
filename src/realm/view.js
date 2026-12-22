import * as T from 'three'
import { lens } from './light.js'
import { createFauna } from './fauna.js'
import { firmament } from './sky.js'
import { landscape } from './land.js'
import { createForest } from './forest.js'
import { createCitadel } from './citadel.js'
import { createCauseway } from './causeway.js'
import { sanctuaries, gleam } from './sanctuaries.js'
import { obstacles, heightAt, isClear, clamp, mix, village, falls } from './valley.js'
import { hamlet } from './hamlet.js'
import { spring } from './spring.js'
import { keepers } from './keepers.js'
import { skyWhale } from './whale.js'

export function createRealm(canvas, quality = 'auto') {
  const low =
    quality === 'low' ||
    (quality === 'auto' &&
      (matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4))
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
  })
  const light = lens(renderer, low)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.info.autoReset = false
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(61, 1, 0.055, 1260)
  scene.fog = new T.FogExp2(0xb9add3, 0.00258)
  const hemi = new T.HemisphereLight(0xc6dbff, 0x91889b, 1.35)
  const sun = new T.DirectionalLight(0xffdeb0, 2.45)
  sun.position.set(-256, 160, 110)
  sun.castShadow = true
  const shadow = sun.shadow
  shadow.mapSize.setScalar(low ? 1024 : 2048)
  Object.assign(shadow.camera, {
    left: -165,
    right: 165,
    bottom: -165,
    top: 165,
    near: 10,
    far: 630,
  })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.00019
  shadow.normalBias = 0.11
  scene.add(hemi, sun, sun.target)
  const sky = firmament(scene)
  const tex = gleam()
  const land = landscape(scene, low)
  const bridge = createCauseway(scene, { low })
  const city = createCitadel(scene, { low })
  const trees = createForest(scene, { low, heightAt, isClear })
  const magic = sanctuaries(scene, tex, low)
  const fauna = createFauna(scene, low)
  const town = hamlet(scene, tex, village, low)
  const grotto = spring(scene, tex, falls, low)
  const locals = keepers(scene, tex, low)
  const whale = skyWhale(scene, tex, low)
  const world = obstacles(
    [land, bridge, city, trees, magic, town, grotto, locals].flatMap((b) => b.solids),
    [...city.lintels, ...town.lintels, ...grotto.lintels],
  )
  const dawn = new T.Color(0xffdeb0),
    moon = new T.Color(0x9eaeff)
  const mist = new T.Color(0x9cacc2),
    cold = new T.Color(0x394b72)
  let scale = 1,
    w,
    h
  function resize() {
    w = canvas.clientWidth || 1
    h = canvas.clientHeight || 1
    camera.aspect = w / h
    const px =
      Math.min(
        window.devicePixelRatio || 1,
        low ? 1.4 : 1.8,
        Math.sqrt((low ? 580000 : quality === 'high' ? 3200000 : 1750000) / (w * h)),
      ) * scale
    renderer.setDrawingBufferSize(w, h, px)
    light.resize(canvas.width, canvas.height)
    camera.updateProjectionMatrix()
  }
  resize()
  function paint(time, position, yaw, pitch, found, dusk = 0, fov = 61, roll = 0) {
    renderer.info.reset()
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) resize()
    camera.position.copy(position)
    camera.rotation.set(pitch, -yaw, roll, 'YXZ')
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    hemi.intensity = mix(1.14, 0.49, dusk)
    sun.intensity = mix(3.35, 1.32, dusk)
    sun.color.lerpColors(dawn, moon, dusk)
    scene.fog.color.lerpColors(mist, cold, dusk)
    sky(time, dusk, found.size === 5)
    trees.update(time, camera)
    fauna(time, camera.position)
    land.update(time, dusk)
    city.update(time)
    bridge.update(time)
    magic.update(time, found)
    town.update(time, dusk)
    grotto.update(time, dusk)
    whale(time)
    locals.update(time, camera.position)
    light.render(scene, camera, sun, dusk, time)
  }
  return {
    world,
    paint,
    camera,
    scene,
    renderer,
    low,
    resize,
    tex,
    setScale(n) {
      const next = clamp(n, 0.58, 1)
      if (next !== scale) {
        scale = next
        resize()
      }
    },
  }
}
