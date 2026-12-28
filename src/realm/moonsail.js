import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { geometry } from './forest-shapes.js'
import { prng } from './valley.js'
import { observatory } from './moonsail-dome.js'
import { courtyard } from './moonsail-court.js'

const { sin, cos, PI } = Math

function atelier(site, low) {
  const shell = [],
    detail = [],
    lit = [],
    flares = []
  const aligned = [[], [], []],
    solids = []
  function solid(x, z, r, top, bottom) {
    const item = { x: site.x + x, z: site.z + z, r, top: site.y + top }
    if (bottom != null) item.bottom = site.y + bottom
    solids.push(item)
  }
  const box = new T.BoxGeometry()
  const gem = new T.OctahedronGeometry()
  const rock = new T.IcosahedronGeometry()
  const small = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const pipe = new T.CylinderGeometry(1, 1, 1, low ? 12 : 18)
  const paving = new T.CylinderGeometry(1, 1, 1, 32)
  const plate = new T.CylinderGeometry(1, 1, 1, low ? 27 : 36).rotateX(PI / 2)
  const ball = new T.SphereGeometry(1, low ? 7 : 10, low ? 4 : 6)
  const torus = new T.TorusGeometry(1, 0.034, 3, low ? 18 : 26)
  const circle = new T.CircleGeometry(1, low ? 36 : 56)
  const wire = new T.CylinderGeometry(1, 1, 1, low ? 4 : 6, 1, true)
  const turn = (p, n) =>
    new T.LatheGeometry(
      p.map((row) => new T.Vector2(...row)),
      n,
    )
  const prism = turn(
    [
      [0.001, -1],
      [0.94, -0.31],
      [1, 0.25],
      [0.001, 1],
    ],
    6,
  ).toNonIndexed()
  prism.computeVertexNormals()
  const piece = new T.Object3D()
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  function place(list, g, c) {
    piece.updateMatrix()
    list.push({ g, color: new T.Color(c), matrix: piece.matrix.clone() })
  }
  function put(list, g, c, x, y, z, w, h = w, d = w, roll = 0, yaw = 0, pitch = 0) {
    piece.position.set(x, y, z)
    piece.rotation.set(pitch, yaw, roll, 'YXZ')
    piece.scale.set(w, h, d)
    place(list, g, c)
  }
  function axis(list, g, c, origin, direction) {
    piece.position.set(...origin)
    piece.quaternion.setFromUnitVectors(up, direction)
    piece.scale.setScalar(1)
    place(list, g, c)
  }
  function rod(list, c, a, b, r) {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    piece.position.set(...a).addScaledVector(dir, 0.5)
    piece.scale.set(r, dir.length(), r)
    piece.quaternion.setFromUnitVectors(up, dir.normalize())
    place(list, wire, c)
  }
  function curve(list, c, points, r) {
    const spline = geometry()
    spline.trunk(
      points.map((p) => new T.Vector3(...p)),
      points.map(() => r),
      low ? 4 : 5,
    )
    list.push({ g: spline.finish(), color: new T.Color(c) })
  }
  return {
    low,
    shell,
    detail,
    lit,
    flares,
    aligned,
    solids,
    solid,
    turn,
    put,
    axis,
    rod,
    curve,
    box,
    gem,
    rock,
    small,
    pipe,
    paving,
    plate,
    ball,
    torus,
    circle,
    prism,
    wire,
  }
}

// Painted masonry and chased metal use the same terrain grain. Warm window
// bounce and the paired prism pools do not add lights to the rest of the valley.
function metal(texture, dusk, energy) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { mineral: { value: texture }, dusk, energy })
    shader.vertexShader =
      'varying vec3 atlasPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\natlasPos=position;',
      )
    shader.fragmentShader =
      'varying vec3 atlasPos;uniform sampler2D mineral;uniform float dusk;uniform vec3 energy;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=atlasPos;
      vec2 uv=vec2(.21*p.x+.061*p.z,.22*p.y-.19*p.z);
      vec3 grit=texture2D(mineral,uv).rgb;
      float streak=.5+.5*cos(35.*uv.x+1.3*grit.x+sin(94.*uv.y));
      vec3 n=normalize(normal);
      float rim=pow(1.-clamp(dot(n,normalize(vViewPosition)),0.,1.),3.);
      float polish=smoothstep(.12,.48,abs(diffuseColor.r-diffuseColor.b));
      vec3 c=outgoingLight*(.48+.38*grit.y+.63*grit.x+.054*streak);
      vec3 altar=p-vec3(sign(p.x)*10.,2.094,3.);
      vec3 core=p-vec3(0.,1.91,0.);
      vec3 light=mix(vec3(.16,.68,.95),vec3(1.,.52,.13),step(0.,p.x));
      float power=p.x<0.?energy.x:energy.y;
      vec3 bounce=light*(.41+power*1.55)/(1.+dot(altar,altar));
      bounce+=vec3(.38,.74,1.)*(.36+1.24*energy.z)/(1.+dot(core,core));
      float glow=max(0.,1.-abs(length(p.xz-vec2(0.,-16.))-10.)*.16);
      glow*=max(0.,1.-abs(p.y-4.)*.19);
      bounce+=vec3(.85,.39,.16)*glow*dusk*.47;
      outgoingLight=c+diffuseColor.rgb*(.13+bounce+polish*rim*.64)+vec3(.19,.49,.63)*rim*.125;
      #include <opaque_fragment>
    `,
      )
  }
  return m
}

// Assemble each orbit in its own equatorial plane. Local roll carries
// satellites around the rim while the inclined plane precesses slowly.
function orbit(k, r, color) {
  const parts = []
  k.put(parts, k.torus, 0xe9b152, 0, 0, 0, r)
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3
    k.put(
      parts,
      i ? k.rock : k.ball,
      i ? 0xe99c4b : color,
      r * cos(a),
      r * sin(a),
      0,
      i ? 0.047 : 0.079,
    )
  }
  return parts
}

function stardust(k, tex, clock, dusk, energy) {
  const xyz = [],
    seeds = [],
    random = prng(6613)
  for (const [x, y, z, r, channel] of k.flares) {
    xyz.push(x, y, z)
    seeds.push(r, channel, 0)
  }
  for (let i = 0; i < (k.low ? 62 : 108); i++) {
    const side = i % 2 ? 1 : -1
    xyz.push(side * (3.9 + random() * 14), 0.33 + random() * 4.21, random() * 22 - 2.6)
    seeds.push(0.089 + 0.217 * random(), 0, random() * 6.28 + 0.01)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 3))
  g.computeBoundingSphere()
  g.boundingSphere.radius += 2
  const dust = new T.PointsMaterial({
    map: tex,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  dust.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk, energy })
    shader.vertexShader =
      'uniform float clock,dusk;uniform vec3 energy;attribute vec3 seed;varying vec3 stellar;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float beat=clock+seed.z;
      vec3 cool=vec3(.16,.61,1.);
      vec3 warm=vec3(1.,.48,.083);
      float lit=seed.y==1.?energy.x:seed.y==2.?energy.y:energy.z;
      stellar=seed.y==2.?warm:cool;
      float amp=.18+.65*lit;
      if(seed.y==0.){
        amp=.25+.36*dusk;
        stellar=position.y<5.?warm:cool;
        if(seed.z>.0){
          transformed+=vec3(.71*cos(beat*.48),.53*sin(beat),.65*sin(.61*beat));
          stellar=cool*(.87+.44*sin(beat*1.87));
        }
      }
      stellar*=amp;
    `,
        )
        .replace('gl_PointSize = size;', 'gl_PointSize = size * seed.x * (.81+.42*amp);')
    shader.fragmentShader =
      'varying vec3 stellar;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight*=stellar;\n#include <opaque_fragment>',
      )
  }
  const stars = new T.Points(g, dust)
  stars.name = 'Moonsail · stardust'
  return stars
}

export function moonsail(site, low, texture, tex) {
  const k = atelier(site, low)
  const group = new T.Group()
  group.name = 'Moonsail Observatory'
  group.position.set(site.x, site.y, site.z)
  const clock = { value: 0 },
    dusk = { value: 0 },
    energy = { value: new T.Vector3() }
  const moving = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const frame = metal(texture, dusk, energy)
  const glass = new T.MeshBasicMaterial({ vertexColors: true })
  const pulse = new T.MeshBasicMaterial({ vertexColors: true })
  pulse.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float wave=.5+.5*sin(dot(position,vec3(2.,4.,1.))+clock*2.1);
      vColor.rgb*=.44+.64*wave+.27*normal.y;
      if(position.y<.18)vColor.rgb+=vec3(.43,.53,.72)*pow(wave,6.);
    `,
      )
  }
  function mesh(name, parts, material) {
    const m = new T.Mesh(assembleStatic(parts), material)
    m.name = 'Moonsail · ' + name
    group.add(m)
    return m
  }
  observatory(k)
  courtyard(k)
  mesh('dome', k.shell, frame)
  const detail = mesh('engravings', k.detail, frame)
  mesh('glass', k.lit, glass)
  const beacons = ['west', 'east', 'zenith'].map((name, i) => mesh(name, k.aligned[i], pulse))
  const first = mesh('inner orbit', orbit(k, 0.496, 0x86eaff), glass)
  const second = mesh('outer orbit', orbit(k, 0.706, 0xffdd80), glass)
  first.position.y = second.position.y = 1.91
  const points = stardust(k, tex, clock, dusk, energy)
  group.add(points)

  function update(time, eye, twilight = 0, stage = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 536 : 520) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 125 : 166) ** 2
    detail.visible = near
    first.visible = second.visible = points.visible = d2 < (low ? 61 : 86) ** 2
    for (let i = 0; i < 3; i++) beacons[i].visible = near && !!(stage & (1 << i))
    energy.value.set(stage & 1, (stage >> 1) & 1, (stage >> 2) & 1)
    dusk.value = twilight
    glass.color.setScalar(1 + 0.32 * twilight)
    if (!near) return
    const t = (clock.value = moving ? time : 0)
    first.rotation.set(1.28, 0.37 + t * 0.14, t * 0.69, 'YXZ')
    second.rotation.set(-0.81, -0.4 - t * 0.156, -0.4 - t * 0.41, 'YXZ')
    pulse.color.setScalar(1.49 + 0.21 * sin(t * 2.4))
  }
  update(0, site)
  return { group, solids: k.solids, lintels: [], update }
}
