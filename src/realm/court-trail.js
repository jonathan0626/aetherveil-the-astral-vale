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
  const amber = [1.9, 0.83, 0.14],
    cream = [2.9, 2.3, 1.15],
    sky = [0.18, 1.14, 1.55],
    indigo = [0.02, 0.16, 0.49]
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
      const inner = edge.map(([u, v, w]) => [u * 0.84, y + (v - y) * 0.84, w * 0.74])
      for (let i = 1; i < edge.length; i++) {
        const j = i - 1
        triangle(root, inner[j], inner[i], i % 2 ? sky : indigo)
        triangle(inner[j], edge[j], edge[i], metal)
        triangle(inner[j], edge[i], inner[i], i % 2 ? cream : amber)
      }
    }
    fan(
      0.003,
      [
        [0.03, 0.037],
        [0.105, 0.126],
        [0.214, 0.158],
        [0.172, 0.077],
        [0.137, 0.031],
        [0.08, 0.006],
        [0.035, -0.004],
      ],
      amber,
    )
    fan(
      -0.013,
      [
        [0.024, -0.004],
        [0.114, 0.001],
        [0.136, -0.048],
        [0.098, -0.069],
        [0.064, -0.134],
        [0.037, -0.056],
      ],
      sky,
    )
    triangle([0, 0.042, 0], [s * 0.052, 0.127, -0.024], [s * 0.014, 0.06, 0], cream)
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
       float beat=.45+.56*sin(24.*seconds-.72*position.y);
       vec3 pos=position;
       pos.z-=abs(pos.x)*sin(beat);
       pos.x*=cos(beat);
       enamel=color;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
     }`,
    fragmentShader: `
     varying vec3 enamel;
     void main(){gl_FragColor=vec4(enamel,1.);}
   `,
  })
  const moth = new T.Mesh(mesh, wing)
  moth.name = 'Lyra · firefly moth'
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
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('remaining', distance)
  const uniforms = { seconds: { value: 0 }, scale: { value: 1 } }
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
    attribute float remaining;
    uniform float seconds,scale;
    varying vec2 glint;
    void main(){
       float pulse=pow(.5+.5*cos(remaining*1.8+seconds*3.3),4.);
       float tip=1.-step(.1,remaining);
       vec3 point=position;
       point.y+=.064*pulse+.28*tip;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
       gl_PointSize=clamp((.215+.123*pulse+.4*tip)*scale/max(.1,gl_Position.w),3.,68.);
       glint=vec2(.36+.73*pulse+tip,smoothstep(.85,1.92,distance(cameraPosition,point)));
    }`,
    fragmentShader: `
    varying vec2 glint;
    void main(){
      vec2 uv=abs(gl_PointCoord*2.-1.);
      float diamond=1.-smoothstep(.025,.32,uv.x+uv.y);
      float sparkle=pow(max(0.,1.-uv.x-uv.y),2.);
      float flare=pow(max(0.,1.-length(uv)),2.);
      float fog=glint.x*glint.y;
      gl_FragColor=vec4(vec3(.17,.84,1.)*(flare*.64+sparkle)+vec3(1.9,1.36,.74)*diamond,fog);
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
        distance.setX(count, next)
        count++
        next += 0.34
      }
      length += d
    }
    geometry.setDrawRange(0, count)
    vertices.needsUpdate = distance.needsUpdate = true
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
