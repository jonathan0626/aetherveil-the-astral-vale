import * as T from 'three'
import { createGarden } from '../garden/index.js'
import { createRider } from '../rider/index.js'
import { sky } from './sky.js'
import { effects } from './effects.js'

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

export function createView(canvas, night) {
  const low = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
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
  function skyFit() {
    const tex = world.background
    if (!tex || !aspect) return
    const ratio = aspect / 1.6
    const rw = Math.min(1, Math.max(0.57, ratio)),
      rh = Math.min(1, Math.max(0.76, 1 / ratio))
    tex.repeat.set(rw, rh)
    tex.offset.set((1 - rw) * 0.44, (1 - rh) * 0.86)
  }
  let w,
    h,
    aspect,
    px = 1,
    portraitHeight,
    slow = 0
  let roll = 2,
    time = 0,
    follow = false,
    zoom = 1,
    lastHome = false
  function lightMode(night) {
    garden.setNight(night)
    hemisphere.color.set(night ? 0x94befd : 0xfff5fa)
    hemisphere.groundColor.set(night ? 0x968bdd : 0xd2ddff)
    hemisphere.intensity = night ? 0.96 : 1.65
    sun.color.set(night ? 0xaaa4ff : 0xffedc8)
    sun.intensity = night ? 1.25 : 2.06
    world.background?.dispose()
    world.background = sky(night)
    skyFit()
  }
  lightMode(night)

  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    aspect = w / h
    skyFit()
    px = Math.min(
      window.devicePixelRatio || 1,
      low ? 1.5 : 2,
      Math.sqrt((low ? 1500000 : 3250000) / (w * h)),
    )
    renderer.setPixelRatio(px)
    renderer.setSize(w, h, false)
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
    const lead = 1 - Math.exp(-dt * 6)
    zoom += ((f.boosting && !reduced ? 1.09 : 1) - zoom) * lead
    const height = Math.max(14.8, 12.8 / aspect) * zoom
    const pitch = 0.86
    const goal = f.target ?? f
    const offsetX = clamp((goal.x - f.x) * 0.405, -3.2, 3.2)
    const offsetZ = clamp((goal.z - f.z) * 0.44, -3.75, 3.75)
    const aim = projected.set(
      f.x + offsetX + f.vx * 0.09,
      f.y + 0.46 + 0.32 * (goal.y - f.y),
      f.z + offsetZ + f.vz * 0.09,
    )
    if (!follow) look.copy(aim)
    else look.lerp(aim, lead)
    follow = true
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
    marker.style.left = edgeX + 'px'
    marker.style.top = edgeY + 'px'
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
  function draw(f, dt) {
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
    fx.update(f, camera, time, dt, hero, px)
    renderer.clear()
    renderer.render(world, camera)
    if (home) {
      renderer.clearDepth()
      renderer.render(portrait, front)
    }
    if (!home && dt > 0.035) slow++
    else slow = Math.max(0, slow - 0.5)
    if (slow > 24 && px > 0.81) {
      slow = 0
      px = Math.max(0.8, px * 0.8)
      renderer.setPixelRatio(px)
    }
  }
  return {
    draw,
    lightMode,
    resize,
    reset() {
      roll = 2
      follow = false
      zoom = 1
      fx.reset()
    },
    roll() {
      roll = 0
    },
    burst: fx.pickup,
  }
}
