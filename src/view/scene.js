import * as T from 'three'
import { createGarden } from '../garden/index.js'
import { createRider } from '../rider/index.js'
import { sky } from './sky.js'
import { effects } from './effects.js'

import { chase, createPacer, pixelBudget } from './pacing.js'

const clamp = T.MathUtils.clamp
function box(camera, width, height) {
  camera.left = -width / 2
  camera.right = width / 2
  camera.top = height / 2
  camera.bottom = -height / 2
  camera.updateProjectionMatrix()
}
function light(scene) {
  const hemisphere = new T.HemisphereLight(0xfff5fa, 0xd2ddff, 1.58)
  const sun = new T.DirectionalLight(0xffedc8, 2.06)
  sun.position.set(-7, 12, 5)
  scene.add(hemisphere, sun)
  return { hemisphere, sun }
}

export function createView(canvas, night, quality = 'auto') {
  const low = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: !low && window.devicePixelRatio < 1.5,
    powerPreference: 'high-performance',
  })
  renderer.autoClear = false
  const world = new T.Scene(),
    portrait = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 165)
  const front = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50)
  front.position.z = 10
  const { hemisphere, sun } = light(world)
  const rim = new T.DirectionalLight(0x9bfaff, 2.4)
  rim.position.set(4, 3, -5)
  portrait.add(rim)
  light(portrait)
  const garden = createGarden(world, { night, low })
  const rider = createRider()
  const fx = effects(world, portrait)
  const look = new T.Vector3(),
    hero = new T.Vector3(),
    projected = new T.Vector3()
  const marker = document.querySelector('#guide-marker'),
    hint = marker.querySelector('span')
  const freeSpace = document.getElementById('selection'),
    logo = document.getElementById('title')
  const pacer = createPacer(),
    follow = chase()
  let w,
    h,
    aspect,
    px = 1,
    portraitHeight
  let roll = 2,
    time = 0,
    lastHome = false
  const skies = new Map()
  let verticalSky, skyAnchor
  function skyFit() {
    if (!aspect) return
    const vertical = aspect <= 1.1
    if (verticalSky !== vertical) {
      for (const map of skies.values()) map.dispose()
      skies.clear()
      verticalSky = vertical
    }
    if (!skies.has(night)) skies.set(night, sky(night, vertical, low))
    const tex = (world.background = skies.get(night))
    skyAnchor = vertical ? 0.33 : 0.5
    const ratio = aspect / (vertical ? 0.6 : 1.6)
    const rw = 0.958 * Math.min(1, ratio),
      rh = 0.958 * Math.min(1, 1 / ratio)
    tex.repeat.set(rw, rh)
    tex.offset.set((1 - rw) * skyAnchor, (1 - rh) * (vertical ? 0.79 : 0.84))
  }

  // The flat court always faces up. Its two lighting contributions change
  // only at twilight, so calculate their sum just once per palette.
  const floor = garden.ground,
    finish = floor.material
  floor.material = new T.MeshBasicMaterial({ map: finish.map })
  floor.material.map.anisotropy = 2
  finish.dispose()
  function lightMode(value) {
    night = value
    garden.setNight(night)
    hemisphere.color.set(night ? 0x94befd : 0xfff5fa)
    hemisphere.groundColor.set(night ? 0x968bdd : 0xd2ddff)
    hemisphere.intensity = night ? 0.96 : 1.65
    sun.color.set(night ? 0xaaa4ff : 0xffedc8)
    sun.intensity = night ? 1.25 : 2.06
    floor.material.color
      .copy(hemisphere.color)
      .multiplyScalar(hemisphere.intensity)
      .add(
        sun.color.clone().multiplyScalar((sun.intensity * sun.position.y) / sun.position.length()),
      )
      .multiplyScalar(1 / Math.PI)
    skyFit()
  }
  lightMode(night)

  function resolution() {
    if (!w || !h) return
    px = pixelBudget(w, h, window.devicePixelRatio, low, quality, pacer.scale)
    if (canvas.width !== Math.floor(w * px) || canvas.height !== Math.floor(h * px))
      renderer.setDrawingBufferSize(w, h, px)
  }
  function setQuality(value) {
    quality = value
    pacer.reset()
    resolution()
  }
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    aspect = w / h
    skyFit()
    pacer.reset()
    resolution()
    lastHome = false
  }
  resize()
  window.addEventListener('resize', resize)
  const observer = new ResizeObserver(() => {
    lastHome = false
  })
  observer.observe(freeSpace)
  observer.observe(logo)
  function frameHero() {
    const vertical = aspect <= 1.1
    let cx, cy, scale
    if (vertical) {
      const y1 = logo.getBoundingClientRect().bottom,
        y2 = freeSpace.getBoundingClientRect().top
      scale = Math.min(Math.max(36, (y2 - y1) / 3.46), w / 3.57)
      cx = w * 0.485
      cy = 0.5 * (y1 + y2)
    } else {
      scale = Math.min(h / 4.56, w / 6.52)
      cx = w * (aspect > 1.9 ? 0.7 : 0.702)
      cy = h * (h < 561 ? 0.51 : 0.46)
    }
    portraitHeight = h / scale
    box(front, w / scale, portraitHeight)
    hero.set((cx - 0.5 * w) / scale, (h * 0.5 - cy) / scale - 0.46, 0)
    lastHome = true
  }
  function titleView() {
    if (!lastHome) frameHero()
    const vertical = aspect <= 1.1
    const height = vertical ? Math.max(36, 20 / aspect) : 30
    const a = 0.58 + (reduced ? 0 : Math.sin(time * 0.1) * 0.1)
    const angle = 0.41
    box(camera, height * aspect, height)
    // Lift the horizon above the garden so the pilot reads against the sky.
    look.set(0, vertical ? 7.1 : 8.15, 0)
    camera.position.set(
      54 * Math.sin(a) * Math.cos(angle),
      look.y + 54 * Math.sin(angle),
      54 * Math.cos(a) * Math.cos(angle),
    )
    camera.lookAt(look)
    rider.root.position.copy(hero)
    rider.root.position.y += reduced ? 0 : Math.sin(time * 1.6) * 0.066
    rider.root.rotation.set(0.07, -0.9 + (reduced ? 0 : Math.sin(time * 0.8) * 0.105), 0.075, 'YXZ')
    rider.update(time, 0.025, { speed: 1.65, boosting: false, landed: false, bank: 0 })
  }
  function flyView(f, dt) {
    // The ground axes always match the screen. Lead gently into each turn.
    lastHome = false
    const aim = follow.update(f, dt, reduced)
    look.set(aim.x, aim.y, aim.z)
    const height = Math.max(14.8, 12.8 / aspect) * aim.zoom
    const pitch = 0.86
    box(camera, height * aspect, height)
    camera.position.set(look.x, look.y + 54 * Math.sin(pitch), look.z + 54 * Math.cos(pitch))
    camera.lookAt(look)
    camera.updateMatrixWorld()
    roll += dt
    const u = Math.min(1, roll / 0.78)
    const turn = reduced ? Math.sin(u * Math.PI) * 0.4 : u * u * (3 - 2 * u) * 2 * Math.PI
    rider.root.position.set(f.x, f.y, f.z)
    rider.root.rotation.set(0, f.yaw, turn, 'YXZ')
    rider.update(time, dt, f)
    if (!f.target || f.landed) {
      marker.hidden = true
      return
    }
    const { x, y, z } = f.target
    projected.set(x, y + 0.1, z).project(camera)
    const dx = x - f.x,
      dz = z - f.z,
      dist = Math.hypot(dx, dz)
    const sx = ((projected.x + 1) * w) / 2,
      sy = ((1 - projected.y) * h) / 2
    const labelY = sy - ((f.course ? 1.7 : 0.5) * h) / height - 22
    const edgeX = clamp(sx, 49, w - 49),
      edgeY = clamp(labelY, Math.min(h * 0.26, 104), h - (w <= 900 ? 115 : 85))
    marker.hidden = false
    marker.style.transform = `translate3d(${edgeX}px,${edgeY}px,0) translate(-50%,-50%)`
    const off = labelY !== edgeY || edgeX !== sx
    // For an off-screen gate, aim along the ground bearing instead of pointing up at the sky.
    const angle = off ? Math.atan2(dx, -dz) : Math.PI
    marker.style.setProperty('--angle', angle + 'rad')
    marker.style.setProperty(
      '--offset',
      off ? -26 - 12 * Math.abs(Math.sin(angle)) + 'px' : '-22px',
    )
    const text =
      (dist < 1.2 && Math.abs(f.y - y) > 0.8 ? (f.y < y ? '↑ ' : '↓ ') : '') +
      Math.ceil(dist) +
      ' m'
    if (hint.textContent !== text) hint.textContent = text
  }
  function draw(f, frameTime) {
    const dt = Math.min(0.1, frameTime)
    if (!w || !h) return
    const home = !f

    time += dt
    if (home) {
      if (rider.root.parent !== portrait) portrait.add(rider.root)
      titleView()
    } else {
      if (rider.root.parent !== world) world.add(rider.root)
      flyView(f, dt)
    }
    garden.update(time, dt, f ?? undefined)
    if (!reduced) {
      const tex = world.background
      const parallax = home ? Math.sin(time * 0.1) * 0.009 : clamp(look.x / 14, -1, 1) * 0.016
      tex.offset.x =
        (1 - tex.repeat.x) * skyAnchor + parallax * Math.min(1, (1 - tex.repeat.x) * 18)
    }
    if (!home && quality === 'auto' && pacer.sample(frameTime)) resolution()
    fx.update(f, camera, time, dt, hero, px, reduced)
    renderer.clear()
    renderer.render(world, camera)
    if (home) {
      renderer.clearDepth()
      renderer.render(portrait, front)
    }
  }
  return {
    draw,
    lightMode,
    setQuality,
    resize,
    reset() {
      roll = 2
      follow.reset()
      pacer.reset()
      fx.reset()
    },
    roll() {
      roll = 0
    },
    burst: fx.pickup,
  }
}
