import * as T from 'three'
import { prng, noise } from './valley.js'

const tau = Math.PI * 2

// Inset brass chart on honed blue stone, with sidereal graduations.
function enamel(low) {
  const c = document.createElement('canvas')
  const n = low ? 512 : 1024
  c.width = c.height = n
  const ctx = c.getContext('2d')
  const rand = prng(996)
  ctx.translate(n / 2, n / 2)
  ctx.scale(n / 1024, n / 1024)
  ctx.fillStyle = '#273447'
  ctx.fillRect(-512, -512, 1024, 1024)
  const circle = (r, tint, w = 2) => {
    ctx.strokeStyle = tint
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.stroke()
  }
  const line = (p, q, tint, w = 1) => {
    ctx.strokeStyle = tint
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(0, p)
    ctx.lineTo(0, q)
    ctx.stroke()
  }
  for (let i = 0; i < 24; i++) {
    ctx.rotate(tau / 24)
    ctx.fillStyle = i % 2 ? '#434450' : '#303848'
    ctx.beginPath()
    ctx.arc(0, 0, 456, 0, tau / 24)
    ctx.arc(0, 0, 125, tau / 24, 0, true)
    ctx.fill()
  }
  for (let i = 0; i < 46000; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#100b1721' : '#ffeada12'
    ctx.fillRect(1024 * rand() - 512, 1024 * rand() - 512, rand() * 6, 2)
  }
  for (const r of [134, 202, 264, 366, 451, 484, 503]) circle(r, '#bc9760', r > 440 ? 4 : 2)
  for (let i = 0; i < 240; i++) {
    ctx.rotate(tau / 240)
    line(483, i % 10 === 0 ? 456 : 472, '#f6ce80', i % 5 === 0 ? 4 : 2)
    if (i % 10) continue
    line(90, 448, '#bb8652', 1.4)
    ctx.fillStyle = '#cfaa68'
    ctx.beginPath()
    ctx.moveTo(0, 105)
    ctx.lineTo(10, 144)
    ctx.lineTo(0, i % 30 ? 222 : 334)
    ctx.lineTo(-10, 144)
    ctx.fill()
    ctx.save()
    ctx.translate(0, -412)
    ctx.fillStyle = '#ffe2a5'
    ctx.textAlign = 'center'
    ctx.font = '500 34px Georgia,serif'
    ctx.fillText(
      ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][(i / 10) % 12],
      0,
      11,
    )
    ctx.restore()
  }
  const tile = new T.CanvasTexture(c)
  tile.colorSpace = T.SRGBColorSpace
  tile.anisotropy = 4
  return tile
}
export function orrery(scene, site, low) {
  const { x, y, z } = site
  const dial = new T.Mesh(
    new T.CircleGeometry(10, 88).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map: enamel(low), roughness: 0.48, metalness: 0.19 }),
  )
  dial.position.set(x, y + 0.024, z)
  dial.receiveShadow = true
  scene.add(dial)
  const root = new T.Group()
  root.position.set(x, y + 8, z - 3)
  scene.add(root)
  const table = new T.DataTexture(
    Uint8Array.from(
      { length: 256 * 256 },
      (_, i) => 128 + 126 * noise((i & 255) * 0.5, (i >> 8) * 0.5),
    ),
    256,
    256,
    T.RedFormat,
  )
  table.wrapS = table.wrapT = T.RepeatWrapping
  table.minFilter = table.magFilter = T.LinearFilter
  table.needsUpdate = true
  const age = { value: 0 }
  const sun = new T.Mesh(
    new T.SphereGeometry(1.85, 48, 32),
    new T.ShaderMaterial({
      uniforms: { age, table: { value: table } },
      vertexShader: `varying vec3 p;varying float ndv;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        ndv=dot(normalize(-v.xyz),normalMatrix*normal);
        p=normal;
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `uniform float age;
      uniform sampler2D table;
      varying vec3 p;varying float ndv;
      float grain(vec2 u){return texture2D(table,u).r;}
      void main(){
        vec2 v=p.xy*.08+p.z*vec2(.013,.08);
        v+=.026*vec2(sin(age*.22+8.*p.y),cos(7.*p.x-age*.3));
        float f=.60*grain(v)+.26*grain(v*3.67+age*.026)+.14*grain(v*13.21);
        float rim=pow(1.-max(0.,ndv),2.);
        vec3 c=mix(vec3(.63,.075,.004),vec3(3.4,1.22,.068),smoothstep(.34,.68,f));
        c+=vec3(3.,2.,.97)*(rim+smoothstep(.67,.79,f));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  root.add(sun)
  const planets = new T.InstancedMesh(
    new T.SphereGeometry(1, 18, 13),
    new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.25, emissive: 0x271809 }),
    6,
  )
  const orbit = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.008, 5, 88),
    new T.MeshStandardMaterial({ color: 0xfac475, metalness: 0.28, emissive: 0x684114 }),
    6,
  )
  const axes = Array.from({ length: 6 }, (_, i) => {
    const plane = new T.Matrix4().makeRotationFromEuler(
      new T.Euler(0.3 + i * 0.47, -0.73 + i * 0.27, i * 0.29),
    )
    const r = 2.52 + i * 0.61
    orbit.setMatrixAt(i, plane.clone().scale(new T.Vector3(r, r, r)))
    planets.setColorAt(
      i,
      new T.Color([0xfbb348, 0x78dbe5, 0xe29650, 0xfbdeb5, 0x70a9f3, 0xf99782][i]),
    )
    return { r, plane }
  })
  root.add(planets, orbit)
  const m = new T.Matrix4(),
    v = new T.Vector3()
  return (t) => {
    age.value = t
    sun.rotation.y = t * 0.09
    axes.forEach(({ r, plane }, i) => {
      const a = (t * 0.52) / (1 + i * 0.28) + i * 2.399
      v.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyMatrix4(plane)
      const d = 0.14 + (i % 3) * 0.094
      planets.setMatrixAt(i, m.makeScale(d, d, d).setPosition(v))
    })
    planets.instanceMatrix.needsUpdate = true
  }
}
