import { skyport } from './skyport.js'
import { lotusmere } from './lotusmere.js'
import { frostveil } from './frostveil.js'
import { frostInlay } from './frost-inlay.js'
import { sunfall } from './sunfall.js'
import { starbay } from './starbay.js'
import { carillon } from './carillon.js'
import { moonroot } from './moonroot.js'
import { tidebell } from './tidebell.js'
import { skyline } from './valley.js'
import * as T from 'three'
import { frontierDistrict } from './frontiers.js'
import { skyhouse } from './skyhouse.js'
import { glassworks } from './glassworks.js'
import { songhall } from './songhall.js'
import { forecourt } from './forecourts.js'
import { lanternPaths } from './lantern-paths.js'
import { halls, farPlane, frontiers, havens, sanctuaries as lookouts } from './valley.js'
import { secretOrrery } from './secret-orrery.js'
import { secretPool } from './secret-pool.js'
import { rimWind } from './rim-wind.js'
import { rookery } from './rookery.js'
import { wagonCamp } from './wagon-camp.js'
import { fairyRing } from './fairy-ring.js'
import { districts as reaches, retreats } from './valley.js'
import { starLibrary } from './star-library.js'
import { amberMill } from './amber-mill.js'
import { silverBasin } from './silver-basin.js'
import { highlandPaths } from './highland-paths.js'
import { glasshouse } from './glasshouse.js'
import { windHarps } from './wind-harps.js'
import { vesperArch } from './vesper-arch.js'
import { waystones } from './waystones.js'
import { lens } from './light.js'
import { createFauna } from './fauna.js'
import { firmament } from './sky.js'
import { buildLandscape } from './land.js'
import { behindValleyFog, prepareLandingShaders } from './frame-budget.js'
import { createForest } from './forest.js'
import { createCitadel } from './citadel.js'
import { createCauseway } from './causeway.js'
import { passage, gateCamera } from './passage.js'
import { offsetZ, gate } from './threshold.js'
import { courtScene, courtSolid } from './court.js'
import { sanctuaries, gleam } from './sanctuaries.js'
import { obstacles, heightAt, isClear, clamp, mix, village, falls } from './valley.js'
import { hamlet } from './hamlet.js'
import { spring } from './spring.js'
import { keepers } from './keepers.js'
import { townsfolk, townsfolkEyes } from './townsfolk.js'
import { localSky } from './sky-sign.js'
import { artisanTables } from './station-art.js'
import { habitatArt } from './habitat-art.js'
import { sunpost as dawnwing } from './sunpost.js'
import { moonsail as dome } from './moonsail.js'
import { prismLights } from './star-watch.js'
import { starRays } from './moonsail-rays.js'
import { sunpost, mistfen, orchard, moonsail, aqueduct, cloudloom, silkFord } from './valley.js'
import { cloudloomSpire } from './cloudloom-art.js'
import { silkMill } from './silk-mill.js'
import { windloomEyrie, grainScatter } from './windloom-eyrie.js'
import { windChimes } from './wind-chimes.js'
import { notesLit } from './windweave.js'
import { prismAqueduct, springWaymarks } from './prism-aqueduct.js'
import { orchard as orchardMill } from './orchard.js'
import { pressStage } from './orchard-life.js'
import { mistfen as fenLodge } from './mistfen.js'
import { skyWhale } from './whale.js'

// Synchronous entry for offline scene rendering. The game yields between
// terrain, city, forest and district builds so the loading UI can paint.
export function createRealm(canvas, quality = 'auto') {
  const jobs = buildRealm(canvas, quality)
  let step
  do {
    step = jobs.next()
  } while (!step.done)
  return step.value
}
export function* buildRealm(canvas, quality = 'auto', settings, street) {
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
  const camera = new T.PerspectiveCamera(61, 1, 0.055, farPlane)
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
  yield 0.08
  const land = yield* buildLandscape(scene, low)
  yield 0.21
  const heart = new T.Group()
  scene.add(heart)
  const bridge = createCauseway(heart, { low })
  yield 0.28
  const city = createCitadel(heart, { low })
  yield 0.39
  const trees = createForest(scene, { low, heightAt, isClear, bedAt: land.bedAt })
  yield 0.5
  const magic = sanctuaries(heart, tex, low)
  const fauna = createFauna(scene, low)
  yield 0.58
  const market = new T.Group(),
    springbank = new T.Group()
  scene.add(market, springbank)
  const town = hamlet(market, tex, village, low)
  const locals = keepers(market, tex, low)
  const neighbours = new T.Group()
  if (street) scene.add(neighbours)
  const passers = street && townsfolk(neighbours, tex, low, true)
  if (passers) for (const fraction of passers.prepare()) yield 0.59 + 0.095 * fraction
  const terraces = street && habitatArt(neighbours, tex, low)
  const tables = street && artisanTables(neighbours, low)
  if (street) for (const actor of street.walkers) actor.eyeLevel = townsfolkEyes[actor.id]
  yield 0.7
  const grotto = spring(springbank, tex, falls, low)
  yield 0.78
  const rays = starRays(moonsail, low)
  scene.add(rays.root)
  const outposts = []
  const landings = []
  const photoSubjects = []
  const special = {
    sunpost: dawnwing,
    mistfen: fenLodge,
    orchard: orchardMill,
    moonsail: dome,
    cloudloom: cloudloomSpire,
    aqueduct: prismAqueduct,
    frostveil,
    lotusmere,
    sunfall,
    starbay,
    skyport,
    carillon,
    moonroot,
    tidebell,
    skyhouse,
    glassworks,
    songhall,
    vesper: vesperArch,
    harps: windHarps,
    rookery,
    glasshouse,
    library: starLibrary,
    mill: amberMill,
    basin: silverBasin,
    camp: wagonCamp,
    bluebell: fairyRing,
    foxglove: fairyRing,
  }
  for (const site of [
    ...frontiers,
    ...havens,
    ...lookouts,
    ...reaches,
    ...retreats,
    ...halls,
    ...skyline,
    sunpost,
    mistfen,
    orchard,
    moonsail,
    aqueduct,
    cloudloom,
  ]) {
    const build = special[site.id] ?? frontierDistrict
    const region = build(site, low, land.texture, tex)
    landings.push({ site, group: region.group })
    const desk = tables?.prepare(site)
    if (desk) region.solids.push(desk)
    land.shade(region.solids)
    scene.add(region.group)
    if (halls.includes(site)) {
      region.hall = site.id
      if (site.id !== 'songhall') {
        const yard = forecourt(site, low)
        land.shade(yard.solids)
        scene.add(yard.group)
        outposts.push(yard)
      }
      // Approximate foundation and roof shade on the static ground texture.
      // The same sky direction is used for the valleys and the central city.
      land.shade([{ x: site.x, z: site.z, r: 7, top: site.y + 10 }])
    }
    if (skyline.includes(site)) region.signal = site.id
    if (site === sunpost) region.post = true
    if (site === mistfen) region.fen = true
    if (site === orchard) region.orchard = true
    if (site === moonsail) region.moonsail = true
    if (site === aqueduct) region.aqueduct = true
    if (site === cloudloom) region.cloudloom = true
    if (site.spell) region.district = site.id
    if (site.id === 'camp') region.camp = true
    outposts.push(region)
    if (region.subject) {
      photoSubjects.push({ site, object: region.subject })
      const trail = highlandPaths(site, low, land.texture, tex)
      scene.add(trail.group)
      land.shade(trail.solids)
      outposts.push(trail)
    }
    yield 0.78 + outposts.length * 0.004
  }
  const mill = silkMill(silkFord, low, land.texture, tex)
  const bells = windChimes(cloudloom, low)
  const eyrie = windloomEyrie(low)
  const scatter = grainScatter(scene)
  for (const stop of [mill, bells, eyrie]) {
    scene.add(stop.group)
    land.shade(stop.solids)
    outposts.push(stop)
  }
  const posts = springWaymarks(low)
  scene.add(posts.group)
  land.shade(posts.solids)
  outposts.push(posts)
  const lanterns = lanternPaths(scene, low)
  yield 0.89
  const districts = [
    { group: market, site: village },
    { group: springbank, site: falls },
  ]
  // Share geometry between visits. Ahead of the activation radius, upload
  // at most one texture each frame. Collision stays resident at any range.
  for (const d of districts) {
    const maps = new Set()
    d.group.traverse((o) => {
      if (!o.material) return
      for (const m of [o.material.map, o.material.bumpMap, o.material.normalMap])
        if (m && m !== tex) maps.add(m)
    })
    d.pending = [...maps]
    d.active = false
  }
  // Queue only the destination's nearby shaders before the camera turns.
  // The low preset draws directly to the canvas, but reflections use the
  // linear target. Reuse the lake's own target without drawing another frame.
  let wardens, lakePrimed = false, waiting, deadline, remaining
  const primed = new Set()
  function warmLanding(pos) {
    if (!renderer.extensions.has('KHR_parallel_shader_compile')) return
    const nearLake = pos.x ** 2 + pos.z ** 2 < 156 ** 2
    const roots = []
    for (const { site, group } of landings) {
      const near = (pos.x - site.x) ** 2 + (pos.z - site.z) ** 2 < 60 ** 2
      if (near || (nearLake && !lakePrimed && site.id === 'canopy')) roots.push(group)
    }
    if (nearLake && !lakePrimed) roots.push(springbank, heart)
    if (!roots.length || roots.every(root => primed.has(root))) return
    const target = renderer.getRenderTarget()
    try {
      if (light.frame) renderer.setRenderTarget(light.frame)
      for (const root of roots) {
        if (primed.has(root)) continue
        renderer.compile(root, camera, scene)
        primed.add(root)
      }
      if (nearLake && !lakePrimed && !light.frame && land.reflectionTarget) {
        renderer.setRenderTarget(land.reflectionTarget)
        for (const root of roots) renderer.compile(root, camera, scene)
        // These are the same layered instanced materials as the lake
        // encounter. The mirror uses its own linear color-space variant.
        if (wardens) renderer.compile(wardens, camera, scene)
      }
      if (nearLake) lakePrimed = true
      // Residents and distant architecture use programs linked at startup.
      // Their first visible draw can be much later than the original compile.
      if (renderer.info.programs.length) {
        waiting = renderer.info.programs.slice()
        deadline = performance.now() + 175
        remaining = 7
      }
    } finally {
      if (renderer.getRenderTarget() !== target) renderer.setRenderTarget(target)
    }
  }
  function buffer(pos, force = false) {
    if (force) warmLanding(pos)
    let budget = force ? 4 : 1
    let pending = false
    for (const d of districts) {
      const range = (pos.x - d.site.x) ** 2 + (pos.z - d.site.z) ** 2
      if (range > 210 ** 2) continue
      while (budget && d.pending.length) {
        renderer.initTexture(d.pending.pop())
        budget--
      }
      if (d.pending.length) pending = true
    }
    // Only during travel. A slow driver must never hold a journey open.
    if (force && waiting) {
      const ready = prepareLandingShaders(waiting)
      if (!ready && remaining-- > 0 && performance.now() < deadline) return false
      waiting = null
    }
    return !pending
  }
  const pads = waystones(scene, settings)
  const wings = frostInlay(scene, low, settings)
  const signs = localSky(scene, settings, low)
  let projection, projectedAt = -Infinity
  const pool = secretPool(scene, low)
  const orrery = secretOrrery(scene, low)
  const wind = rimWind(scene, low)
  const whale = skyWhale(scene, tex, low)
  const world = obstacles(
    [land, bridge, city, trees, magic, town, grotto, locals, ...outposts].flatMap((b) => b.solids),
    [
      ...city.lintels,
      ...town.lintels,
      ...grotto.lintels,
      ...outposts.flatMap((r) => r.lintels ?? []),
    ],
  )
  // Reuse the two existing lights. Approaching a doorway gradually trades
  // direct sun for the stained-glass bounce without another shadow pass.
  const outdoors = new T.Color(0xc6dbff),
    ground = new T.Color(0x91889b)
  const bounce = halls.map((site, i) => ({
    site,
    tint: new T.Color([0xaacfff, 0xffc699, 0xffd7af][i]),
    floor: new T.Color([0x8673bd, 0xe8703b, 0xc66950][i]),
  }))
  function roomLight(eye, dusk) {
    hemi.color.copy(outdoors)
    hemi.groundColor.copy(ground)
    for (const { site, tint, floor } of bounce) {
      const dx = eye.x - site.x,
        dz = eye.z - site.z
      if (Math.abs(dx) > 12 || Math.abs(dz) > 14) continue
      const weight =
        (1 - T.MathUtils.smoothstep(Math.max(Math.abs(dx), Math.abs(dz) * 0.86), 4.2, 10)) *
        (1 - T.MathUtils.smoothstep(eye.y - site.y, 4, 10))
      hemi.color.lerp(tint, weight)
      hemi.groundColor.lerp(floor, weight * 0.8)
      hemi.intensity += weight * (0.18 + 0.24 * dusk)
      sun.intensity *= 1 - weight * 0.46
      break
    }
  }
  const dawn = new T.Color(0xffdeb0),
    moon = new T.Color(0x9eaeff)
  const mist = new T.Color(0x9cacc2),
    cold = new T.Color(0x394b72)
  let pressure = 0,
    photoActive = false,
    scale = 1,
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
      ) * (photoActive ? 1 : scale)
    renderer.setDrawingBufferSize(w, h, px)
    light.resize(canvas.width, canvas.height)
    camera.updateProjectionMatrix()
  }
  resize()
  const courtMotion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let interior,
    inside = false
  const connection = passage(renderer, light, scene, sun)
  let lastPilot, lastFound
  const visitor = { court: true }
  function updateHall(time, player, photo) {
    interior ??= courtScene(tex, low, courtMotion)
    if (!player.court) {
      visitor.x = player.x
      visitor.z = player.z + offsetZ
      visitor.y = player.y - gate.terrace
    }
    interior.tick(
      time,
      player.court ? player : visitor,
      !!settings?.night,
      frozenDusk,
      settings?.hour ?? 9,
    )
    if (photo) interior.trail.tick(time, true)
  }
  let bayNote = 0
  let frozenTime = 0,
    frozenDusk = 0
  function updateOutposts(time, eye) {
    for (const region of outposts) {
      if (region.post) region.update(time, eye, frozenDusk, settings?.mail?.phase === 'sent')
      else if (region.fen) region.update(time, eye, frozenDusk, street?.chime || 0)
      else if (region.moonsail) region.update(time, eye, frozenDusk, prismLights(settings))
      else if (region.aqueduct) region.update(time, eye, frozenDusk, settings?.sluices ?? 0)
      else if (region.cloudloom) region.update(time, eye, frozenDusk, !!(settings?.windweave & 1))
      else if (region === mill) mill.update(time, eye, frozenDusk, !!(settings?.windweave & 2))
      else if (region === eyrie) eyrie.update(eye, settings?.victories?.has('gale'))
      else if (region === bells) bells.update(time, eye, frozenDusk, notesLit(settings))
      else if (region.orchard) region.update(time, eye, frozenDusk, settings ? pressStage(settings) : 0)
      else if (region.signal)
        region.update(
          time,
          eye,
          frozenDusk,
          settings?.signals?.has(region.signal) ?? false,
          region.signal === 'starbay' ? bayNote : 0,
        )
      else if (region.hall)
        region.update(time, eye, settings?.halls?.[region.hall] ?? 0, frozenDusk)
      else if (region.district)
        region.update(time, eye, settings?.awakened?.has(region.district) ?? false)
      else if (region.camp) region.update(time, eye, frozenDusk)
      else region.update(time, eye)
    }
    rays.update(time, eye, frozenDusk, settings?.hour ?? 18, !!street?.skyFlight, street?.observer)
    lanterns(time, eye, settings, frozenDusk)
  }
  function snapshot(view, boom = 0) {
    renderer.info.reset()
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) resize()
    renderView(view, frozenTime, lastFound, frozenDusk, boom, lastPilot, true)
  }
  function paint(
    time,
    position,
    yaw,
    pitch,
    found,
    dusk = 0,
    fov = 61,
    roll = 0,
    boom = 0,
    pilot = null,
  ) {
    renderer.info.reset()
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) resize()
    frozenTime = time
    frozenDusk = dusk
    camera.position.copy(position)
    camera.rotation.set(pitch, -yaw, roll, 'YXZ')
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    inside = !!pilot?.court
    lastPilot = pilot
    lastFound = found
    renderView(camera, time, found, dusk, boom, pilot, false)
  }
  function renderView(view, time, found, dusk, boom, pilot, photo) {
    const joined = connection.align(view, pilot)
    if (inside || joined) {
      updateHall(time, pilot, photo)
      if (!joined) return light.render(interior.scene, view, null, dusk, time)
    }
    const camera = joined ? connection.outdoor : view
    const position = camera.position
    hemi.intensity = mix(1.14, 0.49, dusk)
    sun.intensity = mix(3.35, 1.32, dusk)
    sun.color.lerpColors(dawn, moon, dusk)
    roomLight(position, dusk)
    scene.fog.color.lerpColors(mist, cold, dusk)
    sky(time, dusk, found.size === 5, settings?.hour)
    const screen = land.hiddenBelow(camera, photo)
    trees.update(time, camera, boom, screen)
    fauna(time, camera.position)
    // All central structures and their floating gardens are within 260 m.
    // Keep the initial shadow bake intact even for a far-away saved arrival.
    heart.visible = renderer.shadowMap.needsUpdate || !behindValleyFog(camera, scene.fog, 260)
    land.update(time, dusk, position, photo, camera, pressure, screen)
    city.update(time, pilot ?? position)
    bridge.update(time)
    magic.update(time, found)
    buffer(position)
    for (const d of districts) {
      const dist = (position.x - d.site.x) ** 2 + (position.z - d.site.z) ** 2
      d.active = dist < (d.active ? 162 : 145) ** 2
      d.group.visible = dist < (d.group.visible ? 325 : 303) ** 2
    }
    if (districts[0].active) town.update(time, dusk, settings?.hour)
    grotto.update(time, dusk, camera.position, districts[1].active)
    updateOutposts(time, camera.position)
    pads(time, camera.position)
    wings(time, camera.position)
    wind.update(time, camera.position)
    if (pilot && !inside) {
      pool.update(time, pilot)
      orrery.update(time, pilot)
    }
    whale(time, camera.position)
    const age = time - projectedAt
    if (projection && (age > 6 || age < 0 || !pilot || inside || pilot.speaker ||
        position.distanceToSquared(projection) > 9 * 9)) projection = null
    const strength = projection ? Math.min(1, age * 4, (6 - age) * 2) : 0
    signs(camera, dusk, courtMotion ? time : 0, inside || pilot?.speaker, projection, strength)
    tables?.update(street.present[0]?.keeper, position, courtMotion ? time : 0, courtMotion ? strength : 0)
    locals.update(time, camera.position, pilot)
    if (passers) {
      scatter(courtMotion ? time : 0, position, pilot?.speaker || inside ? null : street.present)
      passers.update(street.present ?? street.walkers, time, camera.position, courtMotion, pilot?.speaker, pilot)
      terraces(time, camera.position, pilot?.speaker || inside ? null : street.habitats?.local,
        courtMotion, pressure)
    }
    if (joined) connection.render(interior.scene, dusk, time)
    else light.render(scene, camera, sun, dusk, time)
  }
  return {
    world,
    projectSign(reading) {
      projection = reading
      projectedAt = frozenTime
    },
    // Queue only the first-encounter shaders. Match the real HDR pass,
    // otherwise Three compiles a second variant on the first live draw.
    // No extra world render, timer or pending promises on context loss.
    warmEncounters(patrols, seal) {
      wardens = patrols
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) return
      const target = renderer.getRenderTarget()
      try {
        if (light.frame) renderer.setRenderTarget(light.frame)
        for (const root of [seal, patrols, neighbours, market, heart])
          renderer.compile(root, camera, scene)
        primed.add(heart)
      } finally {
        if (light.frame) renderer.setRenderTarget(target)
      }
    },
    get pressure() { return pressure },
    get inCourt() {
      return inside
    },
    soundCrystal(note) {
      bayNote = note
    },
    setCourtPath(points) {
      interior?.trail.trace(points)
    },
    cameraBlocked(p, x, y, z) {
      p ??= lastPilot
      return (
        gateCamera(p, x, y, z) ??
        (p?.court ? courtSolid(x, z, 0.14) || y < 0 : world.blocked(x, y, z))
      )
    },
    placeRider(root, inCourt) {
      if (inCourt) interior ??= courtScene(tex, low, courtMotion)
      const parent = inCourt ? interior.scene : scene
      if (root.parent !== parent) parent.add(root)
    },
    buffer,
    paint,
    snapshot,
    photoSubjects,
    camera,
    scene,
    renderer,
    low,
    resize,
    tex,
    photoQuality(active) {
      photoActive = active
      if (scale < 1) resize()
    },
    setBudget(n, level) {
      pressure = level
      const next = clamp(n, 0.58, 1)
      if (next !== scale) {
        scale = next
        resize()
      }
    },
  }
}
