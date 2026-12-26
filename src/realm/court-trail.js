import * as T from 'three'
import { courtResidents } from './court-people.js'

const guide = courtResidents.find((r) => r.id === 'guide')

// A guiding moth made of two pairs of jointed, faceted wings. The entire
// moth is one static geometry, animated at the roots in the vertex shader.
function lanternMoth(seconds) {
  const pos = [],
    colors = []
  function triangle(a, b, c, shade) {
    pos.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(...shade)
  }
  const amber = [2.2, 0.75, 0.06],
    cream = [3.2, 2.34, 1.05],
    sky = [0.07, 1.29, 1.8],
    indigo = [0.012, 0.091, 0.29],
    teal = [0.018, 0.48, 0.85]
  for (const s of [-1, 1]) {
    const a = [0, 0.072, 0],
      b = [0, -0.092, 0],
      c = [s * 0.031, 0.012, 0],
      d = [0, 0.01, 0.031]
    triangle(a, d, c, cream)
    triangle(b, c, d, amber)
    function fan(y, arc, metal) {
      const root = [s * 0.009, y, 0]
      const edge = arc.map(([u, v]) => [s * u, v, -u * 0.23])
      const inner = edge.map(([u, v, w]) => [u * 0.91, y + (v - y) * 0.91, w * 0.9])
      const veins = edge.map(([u, v, w]) => [u * 0.7, y + (v - y) * 0.7, w * 0.48])
      for (let i = 1; i < edge.length; i++) {
        const j = i - 1
        triangle(root, veins[j], veins[i], i % 2 ? sky : teal)
        triangle(veins[j], inner[j], inner[i], indigo)
        triangle(veins[j], inner[i], veins[i], i % 2 ? teal : indigo)
        triangle(inner[j], edge[j], edge[i], metal)
        triangle(inner[j], edge[i], inner[i], i % 2 ? cream : amber)
      }
    }
    // An inlaid four-point star in each forewing, echoed at the tail tips.
    function jewel(x, y, r, color) {
      const center = [s * x, y, 0.008 - x * 0.08]
      const tip = (i) => {
        const radius = i % 2 ? r * 0.32 : r
        return [
          center[0] + radius * Math.sin((i * Math.PI) / 4),
          y + 1.3 * radius * Math.cos((i * Math.PI) / 4),
          center[2],
        ]
      }
      for (let i = 0; i < 8; i++) triangle(center, tip(i), tip(i + 1), i % 2 ? color : cream)
    }
    fan(
      0.003,
      [
        [0.03, 0.037],
        [0.1, 0.119],
        [0.199, 0.169],
        [0.271, 0.184],
        [0.213, 0.096],
        [0.224, 0.083],
        [0.165, 0.048],
        [0.172, 0.035],
        [0.123, 0.014],
        [0.08, 0.006],
        [0.035, -0.004],
      ],
      amber,
    )
    fan(
      -0.013,
      [
        [0.024, -0.004],
        [0.142, 0.001],
        [0.176, -0.052],
        [0.126, -0.061],
        [0.112, -0.095],
        [0.085, -0.08],
        [0.056, -0.173],
        [0.037, -0.056],
      ],
      sky,
    )
    jewel(0.159, 0.091, 0.033, amber)
    jewel(0.1, -0.039, 0.018, sky)
    jewel(0.055, -0.184, 0.012, amber)
    triangle([0, 0.042, 0], [s * 0.052, 0.127, -0.024], [s * 0.014, 0.06, 0], cream)
    jewel(0.052, 0.126, 0.007, cream)
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const wing = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { seconds },
    vertexShader: `
     uniform float seconds;
     varying vec3 enamel;
     void main(){
       float beat=.32+.54*sin(17.*seconds-1.85*position.y);
       vec3 pos=position;
       pos.z-=abs(pos.x)*sin(beat);
       pos.x*=cos(beat);
       float sheen=pow(.5+.5*cos(4.2*seconds-24.*abs(pos.x)+5.*pos.y),5.);
       enamel=color*(.86+.45*sheen)+vec3(.07,.26,.33)*sheen;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
     }`,
    fragmentShader: `
     varying vec3 enamel;
     void main(){
       gl_FragColor=vec4(enamel,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }
   `,
  })
  const moth = new T.Mesh(mesh, wing)
  moth.name = 'Lyra · firefly moth'
  moth.scale.setScalar(1.24)
  moth.visible = false
  return moth
}

// One reusable path of glints, only visible after asking Lyra for directions.
// Phase is tied to distance to the destination, so footsteps don't restart
// the pulse when the player rounds a corner.
export function courtTrail(scene, motion) {
  const max = 150
  const geometry = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(new Float32Array(max * 3), 3).setUsage(T.DynamicDrawUsage)
  const distance = new T.BufferAttribute(new Float32Array(max), 1).setUsage(T.DynamicDrawUsage)
  const ahead = new T.BufferAttribute(new Float32Array(max * 2), 2).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('remaining', distance)
  geometry.setAttribute('ahead', ahead)
  const uniforms = { seconds: { value: 0 }, scale: { value: 1 } }
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
    attribute float remaining;
    attribute vec2 ahead;
    uniform float seconds,scale;
    varying vec2 glint;
    varying vec2 strand, dust;
    void main(){
       float phase=remaining*1.8+seconds*4.2;
       float pulse=pow(.5+.5*cos(phase),5.);
       float tip=1.-step(.1,remaining);
       vec4 eye=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*eye;
       float pixels=.5*projectionMatrix[1][1]*scale;
       gl_PointSize=clamp((.83+.3*tip)*pixels/max(.1,-eye.z),4.,94.);
       // A short luminous thread joins this star to the next star in the
       // direction of travel. Its endpoint follows the bends in the route.
       vec3 toEye=(modelViewMatrix*vec4(ahead.x,position.y,ahead.y,1.)).xyz;
       strand=(toEye.xy/max(.1,-toEye.z)-eye.xy/max(.1,-eye.z))*pixels/gl_PointSize;
       glint=vec2(pulse+tip,smoothstep(.95,2.,distance(cameraPosition,position)));
       float spin=remaining*7.23+seconds*1.5;
       dust=vec2(.26*cos(spin),.22+.13*sin(spin*1.67));
    }`,
    fragmentShader: `
    varying vec2 glint;
    varying vec2 strand, dust;
    void main(){
      vec2 uv=(gl_PointCoord-.5)*vec2(1.,-1.);
      float u=clamp(dot(uv,strand)/max(.00001,dot(strand,strand)),0.,1.);
      float d=length(uv-u*strand);
      float thread=1.-smoothstep(.008,.035,d);
      float pulse=min(1.,glint.x);
      vec2 q=abs(uv)/(.12+.24*pulse);
      float star=1.-smoothstep(.17,1.,q.x+q.y+18.*q.x*q.y);
      float flare=max(0.,1.-length(q));
      float spark=1.-smoothstep(.008,.05,length(uv-dust));
      vec3 ice=vec3(.045,.77,1.2), gold=vec3(1.9,1.04,.21);
      vec3 color=ice*(.45*thread+.18*(1.-smoothstep(.0,.11,d)))+
        gold*(.27*spark+flare*flare)*pulse+vec3(2.1,1.59,.65)*star*(.26+pulse);
      gl_FragColor=vec4(color,glint.y);
    }`,
  })
  const stars = new T.Points(geometry, material)
  stars.name = 'Lyra · lantern trail'
  stars.frustumCulled = false
  stars.visible = false
  stars.renderOrder = 5
  stars.onBeforeRender = (renderer) => {
    uniforms.scale.value = renderer.domElement.height
  }
  const moth = lanternMoth(uniforms.seconds)
  const aim = new T.Vector3()
  const glide = new T.Vector3()
  let lastTime = null
  scene.add(stars, moth)
  function trace(points) {
    let count = 0,
      length = 0,
      next = 0
    for (let i = (points?.length ?? 0) - 1; i > 0; i--) {
      const a = points[i],
        b = points[i - 1]
      const d = Math.hypot(a.x - b.x, a.z - b.z)
      while (next < length + d && count < max) {
        const u = (next - length) / d
        vertices.setXYZ(count, a.x + u * (b.x - a.x), 0.2, a.z + u * (b.z - a.z))
        const forward = Math.max(0, count - 1)
        ahead.setXY(count, vertices.getX(forward), vertices.getZ(forward))
        distance.setX(count, next)
        count++
        next += 0.34
      }
      length += d
    }
    geometry.setDrawRange(0, count)
    vertices.needsUpdate = distance.needsUpdate = ahead.needsUpdate = true
    stars.visible = count > 0
    if (!count) {
      moth.visible = false
      lastTime = null
      return
    }
    const focus = Math.max(0, count - 10) * 3
    aim.set(vertices.array[focus], 1.32, vertices.array[focus + 2])
    // Rise gently over Lyra's head when leading the player past her.
    const clearance = Math.hypot(aim.x - guide.x, aim.z - guide.z)
    aim.y += 0.98 * (1 - T.MathUtils.smoothstep(clearance, 0.78, 2.4))
    if (lastTime === null) glide.copy(aim)
  }
  function tick(time, hidden, p) {
    stars.visible = !hidden && geometry.drawRange.count > 0
    moth.visible = stars.visible
    if (!stars.visible) return
    if (motion) uniforms.seconds.value = time
    const t = uniforms.seconds.value
    const dt = lastTime === null ? 0 : Math.min(0.15, Math.max(0, time - lastTime))
    lastTime = time
    glide.lerp(aim, motion ? 1 - Math.exp(-dt * 7) : 1)
    moth.position.copy(glide)
    moth.position.y += 0.083 * Math.sin(t * 3.1)
    moth.rotation.y = Math.atan2(p.x - moth.position.x, p.z - moth.position.z)
    moth.rotation.z = 0.09 * Math.sin(t * 2.42)
  }
  trace(null)
  return { trace, tick }
}
