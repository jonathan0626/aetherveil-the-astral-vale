import * as T from 'three'
import { assembleStatic } from './static-batch.js'

// The inner rail, tilted orbit, pendants, moon and underwater light lenses
// share a single solid draw. Their only inputs at runtime are the same three
// scalar uniforms as the water, so pausing the water freezes the clock too.
const vertexShader = `
attribute vec3 inlay;
uniform float time, wish;
varying vec3 norm;
varying float style, shine;
void main(){
 vec3 p=position, n=normal;
 style=inlay.x;
 if(inlay.y>0.){
  // The phase and distance from the fixed pin are identical at the join
  // between each crystal and its chain. Rock them as one piece.
  float a=.11*sin(time*1.21+inlay.z);
  float d=inlay.y-p.y;
  p+=vec3(.982*sin(a),1.-cos(a),-.187*sin(a))*d;
 }
 if(style==4.)p.y+=.05*sin(time*1.6)+.1*wish;
 float az=p.x*.982-p.z*.187;
 float beat=cos(az*1.65+p.y*1.38-time*1.06);
 shine=smoothstep(.68,1.,beat);
 norm=normalMatrix*n;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

const fragmentShader = `
uniform float night,wish;
varying float style,shine;
varying vec3 norm;
void main(){
 vec3 n=normalize(norm);
 float high=.5+.5*dot(n,vec3(-.45,.8,.39));
 float flash=smoothstep(.76,.98,dot(n,vec3(-.33,.4,.85)));
 vec3 gold=mix(vec3(.33,.16,.09),vec3(1.,.78,.35),high);
 vec3 honey=vec3(1.,.95,.63);
 vec3 color;
 if(style<.5){
  color=gold+(.19*shine+.35*flash+.17*night)*honey;
 }else if(style<1.5){
  color=mix(vec3(.02,.30,.37),vec3(.56,1.,.97),high);
  color+=vec3(.33,.58,.69)*(.56*night+.46*shine+flash);
 }else if(style<2.5){
  color=mix(gold,honey,.23+.24*night+.25*shine)+.33*flash;
 }else if(style<3.5){
  color=mix(vec3(.05,.14,.25),vec3(.11,.49,.55),high);
 }else{
  color=mix(vec3(1.,.60,.14),vec3(1.,1.,.83),.23+.48*high+.28*night);
 }
 gl_FragColor=vec4(mix(color,vec3(1.,1.,.85),wish*(.38+.52*shine)),1.);
}`

export function buildOrrery(uniforms, low = false) {
  const parts = [],
    styles = []
  const brass = 0,
    opal = 1,
    light = 2,
    enamel = 3,
    star = 4
  const frame = new T.Matrix4().makeRotationY(0.188)
  const axis = frame.clone().multiply(new T.Matrix4().makeTranslation(0, 2.12, -0.74))
  const arch = axis.clone().multiply(new T.Matrix4().makeRotationX(-0.28))
  const position = new T.Vector3(),
    scale = new T.Vector3()
  function part(g, matrix, kind, pin = 0, phase = 0) {
    parts.push({ g, matrix })
    styles.push([kind, pin, phase])
  }
  function place(base, x, y, z, roll = 0) {
    return base.clone().multiply(new T.Matrix4().makeRotationZ(roll).setPosition(x, y, z))
  }
  const bead = new T.SphereGeometry(1, low ? 5 : 7, 4),
    gem = new T.OctahedronGeometry(1)
  function jewel(g, base, x, y, z, w, h, d, kind, roll = 0, pin, phase) {
    part(g, place(base, x, y, z, roll).scale(scale.set(w, h, d)), kind, pin, phase)
  }
  function spark(base, x, y, z, r, kind) {
    for (let i = 0; i < 2; i++)
      jewel(gem, base, x, y, z, 0.19 * r, r * (i ? 0.78 : 1), 0.14 * r, kind, (i * Math.PI) / 2)
  }
  function arc(base, r, t, end, kind) {
    const rail = new T.TorusGeometry(r, t, low ? 3 : 4, low ? 28 : 42, 2 * end)
    part(rail, place(base, 0, 0, 0, Math.PI / 2 - end), kind)
  }
  // The ends of the primary horseshoe sink into the bowl. A second,
  // off-axis ecliptic passes behind the head and clears both ears.
  arc(arch, 1.55, 0.064, 2.33, brass)
  arc(arch, 1.4, 0.025, 2.28, light)
  const ecliptic = axis
    .clone()
    .multiply(new T.Matrix4().makeRotationZ(0.38))
    .multiply(new T.Matrix4().makeRotationX(-1.74))
  arc(ecliptic, 1.89, 0.026, 1.57, light)
  const tick = new T.BoxGeometry(0.025, 0.105, 0.032)
  for (let i = -17; i <= 17; i++) {
    const a = (i * Math.PI) / 24,
      s = Math.sin(a),
      c = Math.cos(a)
    const at = place(arch, s * 1.5, c * 1.5, 0.05, -a)
    if (i % 4) part(tick, at, light)
    else {
      jewel(bead, at, 0, 0, 0, 0.127, 0.155, 0.09, enamel)
      spark(at, 0, 0, 0.1, 0.195, light)
    }
  }
  // Counterweights at each end. Motion is computed in world-up coordinates
  // after assembling the tilted arm, keeping the anchors stationary.
  for (const side of [-1, 1]) {
    for (const [base, r, angle, height, phase] of [
      [ecliptic, 1.89, Math.PI / 2, 0.46, 0],
      [arch, 1.545, 1.08, 0.35, 2],
    ]) {
      const a = side * angle
      const pin = place(base, Math.sin(a) * r, Math.cos(a) * r, 0)
      position.setFromMatrixPosition(pin)
      const y = position.y,
        p = phase + side
      const top = new T.Matrix4().setPosition(position)
      jewel(bead, top, 0, 0, 0, 0.1, 0.1, 0.1, light)
      part(
        new T.CylinderGeometry(0.012, 0.012, height, 4, 1, true),
        place(top, 0, -height * 0.5, 0),
        brass,
        y,
        p,
      )
      jewel(gem, top, 0, -height - 0.1, 0, 0.108, 0.205, 0.108, opal, 0, y, p)
    }
  }

  // Tangent gold crescent and levitating north star at the crown.
  const moon = new T.Shape()
  moon.moveTo(0.18, 0.32)
  moon.bezierCurveTo(-0.48, 0.53, -0.55, -0.46, 0.12, -0.34)
  moon.quadraticCurveTo(0.29, -0.31, 0.34, -0.16)
  moon.bezierCurveTo(-0.025, -0.34, -0.19, 0.176, 0.18, 0.32)
  const crown = place(arch, 0, 1.81, 0.1, -0.18)
  part(
    new T.ExtrudeGeometry(moon, {
      depth: 0.062,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.014,
      bevelThickness: 0.015,
      curveSegments: low ? 5 : 8,
    }),
    crown,
    light,
  )
  spark(crown, 0.13, 0.065, 0.088, 0.187, star)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3
    part(
      new T.CylinderGeometry(0.075, 0.075, 0.025, 12),
      new T.Matrix4().makeTranslation(0.94 * Math.sin(a), 0.36, 0.94 * Math.cos(a)),
      light,
    )
  }
  const geometry = assembleStatic(parts)
  const inlay = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
  let offset = 0
  parts.forEach(({ g }, i) => {
    const [kind, pin, phase] = styles[i]
    for (let j = 0; j < g.attributes.position.count; j++) inlay.setXYZ(offset++, kind, pin, phase)
  })
  geometry.setAttribute('inlay', inlay)
  geometry.boundingSphere.radius += 0.2
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    toneMapped: false,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Celestial clock / lunar arch and pendulums'
  return mesh
}
