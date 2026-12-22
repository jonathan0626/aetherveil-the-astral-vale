import * as T from 'three'
import { levelOf } from './progression.js'
import { items } from './treasure.js'

// A turntable lit independently of the valley. The actual equipped rig moves
// here while the game is paused. No second GL context or copy of the skin.
export function studio() {
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xffedd5, 2.35)
  key.position.set(-4, 6, 5)
  const rim = new T.DirectionalLight(0x80daff, 3.8)
  rim.position.set(4, 3, -3)
  scene.add(new T.HemisphereLight(0xddeaff, 0x927176, 1.36), key, rim)
  const clock = { value: 0 }
  const pose = { value: new T.Vector3() }
  const accent = { value: new T.Color(0x7fcaff) }
  const painted = new T.ShaderMaterial({
    uniforms: { time: clock, accent },
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 coords; void main(){coords=uv; gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `
      uniform float time;
      uniform vec3 accent;
      varying vec2 coords;
      float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
      void main(){
        vec2 p=coords-vec2(.5,.55);
        float glow=exp(-dot(p,p)*7.);
        vec3 c=mix(vec3(.018,.032,.089),vec3(.09,.12,.22)+accent*.17,glow);
        vec2 sky=coords*vec2(79.,54.);
        float f=hash(floor(sky));
        float stars=(1.-smoothstep(.0,.097,length(fract(sky)-.5)))*smoothstep(.9,1.,f);
        c+=vec3(.8,.82,.73)*stars*(.4+.28*sin(f*460.+time));
        vec2 cell=coords*vec2(14.,9.);
        float seed=hash(floor(cell));
        float phase=seed*37.+time*.42;
        vec2 drift=vec2(sin(phase),cos(phase*.7))*.27;
        vec2 dust=fract(cell)-.5-drift;
        float glowDust=1./(1.+dot(dust,dust)*1250.);
        c+=vec3(.9,.73,.45)*glowDust*glowDust*smoothstep(.7,1.,seed)*(.55+.35*sin(phase));
        c+=.013*(hash(gl_FragCoord.xy)-.5);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const backdrop = new T.Mesh(new T.PlaneGeometry(2, 2), painted)
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  scene.add(backdrop)
  const floor = new T.Mesh(
    new T.CircleGeometry(1.25, 96),
    new T.ShaderMaterial({
      uniforms: { pose },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform vec3 pose;
      void main(){
        float d=length(v), angle=atan(v.y,v.x);
        float gold=1.-smoothstep(.003,.01,min(abs(d-.91),abs(d-1.09)));
        float ticks=smoothstep(.91,.99,cos(angle*64.))*(1.-smoothstep(.015,.035,abs(d-.986)));
        float ink=1.-smoothstep(.1,1.25,d);
        vec2 local=mat2(pose.x,-pose.y,pose.y,pose.x)*v;
        vec2 sole=(vec2(abs(local.x),local.y)-vec2(.154,-.03))*vec2(7.5,4.5);
        float contact=exp(-dot(sole,sole)*1.4)*pose.z;
        float shade=min(1.,exp(-dot(v,v)*4.)+.5*contact);
        gl_FragColor=vec4(mix(mix(vec3(.19,.32,.4),vec3(.01,.03,.077),shade),vec3(.92,.75,.42),gold+ticks),clamp(.77*ink+.66*gold+.5*ticks+.3*contact,0.,1.));
      }`,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  return { scene, clock, pose, accent }
}

export function wardrobe(engine, rider, settings, close) {
  const $ = (id) => document.getElementById(id)
  const panel = $('portrait')
  const camera = new T.PerspectiveCamera(32, 1, 0.05, 20)
  const root = rider.root
  let room,
    yaw = 0,
    t = 0,
    zoom = false,
    flying = false,
    drag = null
  const angle = (delta) => {
    yaw += delta
  }
  const home = new T.Vector3()
  const rotation = new T.Euler()
  let visible
  function mode() {
    $('portraitZoom').setAttribute('aria-pressed', String(zoom))
    $('portraitMount').setAttribute('aria-pressed', String(flying))
  }
  function open() {
    room ||= studio()
    home.copy(root.position)
    rotation.copy(root.rotation)
    visible = root.visible
    root.visible = true
    room.scene.add(root)
    yaw = -0.32
    zoom = flying = false
    mode()
    $('portraitMount').hidden = !settings.gear.broom
    $('portraitGear').textContent = ['armor', 'wand', 'broom']
      .filter((k) => settings.gear[k])
      .map((k) => items[settings.gear[k]][+settings.zh])
      .join(' · ')
    $('portraitRank').textContent = 'Lv. ' + levelOf(settings.progress.xp)
    panel.hidden = false
    $('portraitBack').focus({ preventScroll: true })
    draw(0.4)
  }
  function leave() {
    panel.hidden = true
    drag = null
    engine.resize()
    engine.scene.add(root)
    root.position.copy(home)
    root.rotation.copy(rotation)
    root.visible = visible
  }
  function draw(dt) {
    t += dt
    const canvas = engine.renderer.domElement
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    const aspect = w / h
    // Only the portrait uses extra samples for the fur and fine metallic trim.
    // Leave the valley's internal render targets and dynamic scale alone.
    const density = Math.min(2, Math.sqrt((engine.low ? 820000 : 2300000) / (w * h)))
    if (canvas.width !== Math.floor(w * density) || canvas.height !== Math.floor(h * density)) {
      engine.renderer.setDrawingBufferSize(w, h, density)
    }
    if (camera.aspect !== aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const center = zoom ? (flying ? 1.65 : 1.44) : flying ? 1.29 : 1.04
    const scale = zoom
      ? Math.max(1.54, 1.27 / aspect)
      : Math.max(2.96, (flying ? (settings.gear.broom === 'phoenix' ? 3.44 : 2.84) : 2.32) / aspect)
    const dist = scale / (2 * Math.tan((16 * Math.PI) / 180))
    camera.position.set(0, center + 0.14 * dist, dist)
    camera.lookAt(0, center, 0)
    root.position.set(0, flying ? 1.1 : 0.86, 0)
    root.rotation.set(0, yaw, 0)
    rider.update(t, dt, { speed: 0, flying, landed: !flying, gear: settings.gear })
    room.clock.value = t
    room.pose.value.set(Math.cos(yaw), Math.sin(yaw), flying ? 0 : 1)
    engine.renderer.info.reset()
    engine.renderer.render(room.scene, camera)
  }
  for (const [id, act] of Object.entries({
    portraitBack: close,
    portraitLeft: () => angle(-Math.PI / 4),
    portraitRight: () => angle(Math.PI / 4),
    portraitZoom: () => {
      zoom = !zoom
      mode()
    },
    portraitMount: () => {
      flying = !flying
      mode()
    },
  }))
    $(id).addEventListener('click', act)
  const pad = $('turntable')
  pad.addEventListener('pointerdown', (e) => {
    if (drag) return
    pad.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX }
  })
  pad.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    angle(((e.clientX - drag.x) * Math.PI * 2) / Math.max(300, pad.clientWidth * 0.78))
    drag.x = e.clientX
  })
  pad.addEventListener('lostpointercapture', () => {
    drag = null
  })
  window.addEventListener('keydown', (e) => {
    if (panel.hidden) return
    if (e.key === 'Escape' || e.code === 'KeyB') {
      if (!e.repeat) close()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      angle((e.key === 'ArrowLeft' ? -1 : 1) * 0.18)
    else return
    e.preventDefault()
  })
  return { open, leave, draw }
}
