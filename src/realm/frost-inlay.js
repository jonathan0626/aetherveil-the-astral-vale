import * as T from 'three'
import { frostveil as site, wingMarks } from './signals.js'

// One print for the entire aisle. Red carries the metalwork and green the
// luminous enamel. Recolour the channels in the shader, never redraw the map.
function enamel(low) {
  const canvas = document.createElement('canvas')
  const size = low ? 256 : 384
  canvas.width = size
  canvas.height = size * 4
  const c = canvas.getContext('2d')
  c.scale(size / 4, size / 4)
  c.translate(2, 2)
  c.lineJoin = c.lineCap = 'round'
  const gold = '#f00',
    light = '#0f0'
  function path(d, width = 0.018, paint = gold, fill) {
    const shape = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(shape)
    }
    c.lineWidth = width
    c.strokeStyle = paint
    c.stroke(shape)
  }
  function ring(r, width, color) {
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    path('M.15 1.53 Q.45 2.38 .03 3 Q.42 3.62 .1 4.7 M.1 7.3 Q.4 8.35 .03 9 Q.4 9.65 .1 10.7')
    c.restore()
  }
  for (const y of [3, 9]) {
    c.save()
    c.translate(0, y)
    path('M0 -.55 L.12 0 L0 .55 L-.12 0 Z', 0.023, gold, light)
    c.restore()
  }
  for (const [i, z] of [0, ...wingMarks].entries()) {
    c.save()
    c.translate(0, z)
    if (i) c.scale(0.84, 0.84)
    ring(1.22, 0.023, gold)
    ring(1.38, 0.034, light)
    ring(1.45, 0.021, gold)
    for (let n = 0; n < 24; n++) {
      c.rotate(Math.PI / 12)
      if (n % 6 === 0) path('M0 1.13 L.092 1.38 L0 1.69 L-.092 1.38 Z', 0.023, gold, light)
      else path('M0 1.26 V1.33', 0.029, gold)
    }
    for (const sign of [-1, 1]) {
      c.save()
      c.scale(sign, 1)
      const lit = !i || (i === 1 ? sign < 0 : sign > 0)
      const vein = lit ? light : gold
      path(
        'M.04 0 Q.3 -.78 1 -.63 Q.99 -.09 .59 .04 Q.85 .3 .44 .94 Q.48 .56 .04 .22 Z',
        0.043,
        vein,
      )
      path(
        'M.08 .04 Q.42 -.24 .98 -.61 M.07 .09 Q.45 .1 .59 .04 M.07 .15 Q.43 .22 .46 .73',
        0.023,
        vein,
      )
      if (lit) path('M.33 -.14 Q.54 -.5 .8 -.5 Q.69 -.21 .33 -.14Z', 0.022, light, light)
      path('M.02 -.27 Q.06 -.56 .32 -.78', 0.024)
      c.restore()
    }
    path('M0 -.4 L.078 .04 L0 .51 L-.078 .04Z', 0.024, gold, light)
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  return map
}

export function frostInlay(scene, low, settings) {
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let strip
  function build() {
    const material = new T.ShaderMaterial({
      uniforms: {
        printMap: { value: enamel(low) },
        clock: { value: 0 },
        lit: { value: new T.Vector3() },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 coord;
        void main(){
          coord=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D printMap;
        uniform vec3 lit;
        uniform float clock;
        varying vec2 coord;
        void main(){
          vec2 ink=texture2D(printMap,coord).rg;
          vec2 p=vec2((coord.x-.5)*4.,(1.-coord.y)*16.-2.);
          float seal=clamp(floor((p.y+3.)/6.),0.,2.);
          float state=seal<.5 ? lit.z : seal<1.5 ? lit.y : lit.x;
          float d=length(vec2(p.x,p.y-seal*6.));
          float pulse=.5+.5*cos(3.*clock+p.y*1.0472);
          float halo=.24*exp(-2.*d*d)+.11*exp(-14.*pow(abs(d-(seal<.5?1.38:1.16)),2.));
          vec3 gold=vec3(1.,.55,.14);
          vec3 hue=state>.5 ? gold : vec3(.18,.85,1.);
          float strength=state<0. ? .17 : state>.5 ? .77 : 1.15+.58*pulse;
          vec3 color=gold*ink.r*.71+hue*strength*(ink.g+halo);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    })
    strip = new T.Mesh(new T.PlaneGeometry(4, 16), material)
    strip.name = 'Frostveil · wing trail'
    strip.rotation.x = -Math.PI / 2
    strip.position.set(site.x, site.y + site.padHeight + 0.016, site.z + 6)
    scene.add(strip)
  }
  return (time, eye) => {
    const d = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    if (d > 96 ** 2) {
      if (strip) strip.visible = false
      return
    }
    if (!strip) build()
    strip.visible = true
    const { lit, clock } = strip.material.uniforms
    const awake = settings?.signals?.has(site.id)
    const marks = awake ? 3 : (settings?.wings ?? 0)
    lit.value.set(marks & 1, (marks & 2) >> 1, awake ? 1 : marks === 3 ? 0 : -1)
    clock.value = motion ? time : 0
  }
}
