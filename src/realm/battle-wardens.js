import * as T from 'three'
import { beast } from './beast-forms.js'
import { sculpt } from './beast-sculpt.js'
import { groundArt } from './ground-art.js'
import { gates } from './valley.js'
import { assembleStatic } from './static-batch.js'

const { sin, cos, PI } = Math
const tau = 2 * PI
const gold = 0xebac52,
  pale = 0xffda89,
  copper = 0x9c5533
const steel = 0x5d6289,
  ink = 0x252037,
  violet = 0x9247ff
const opal = 0x9ca4d9

// A feather is a forged blade, with a raised keel, bevel and hollow back.
// The same swept cross section forms the claws supporting the stone.
function blade(start, elbow, tip, thickness, steps) {
  const p = [],
    ids = []
  const path = new T.QuadraticBezierCurve3(
    new T.Vector3(...start),
    new T.Vector3(...elbow),
    new T.Vector3(...tip),
  )
  const section = [
    [-1, 0],
    [-0.79, 0.23],
    [0.19, 0.81],
    [0.81, 0.22],
    [1, 0],
    [0, -0.5],
  ]
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = path.getPoint(t),
      d = path.getTangent(t)
    const w = thickness * (0.23 + sin(PI * t) ** 0.67) * (1 - t * 0.72)
    for (let j = 0; j < 6; j++) {
      const [side, height] = section[j]
      p.push(a.x - side * w * d.y, a.y + side * w * d.x, a.z + height * w)
      if (i === 0) continue
      const k = i * 6 + j,
        l = i * 6 + ((j + 1) % 6)
      ids.push(k - 6, l - 6, l, k - 6, l, k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(ids)
  g.computeVertexNormals()
  return g
}

function armour(boss, low) {
  const parts = []
  const pose = new T.Object3D()
  const round = new T.SphereGeometry(0.89, low ? 18 : 27, low ? 12 : 18)
  const jewel = new T.OctahedronGeometry(1)
  const facets = low ? 18 : 31
  const rim = boss ? 0xff7c32 : gold
  const glow = boss ? 0xff8346 : 0xb785ff
  // motion = 1 hinged wing, 2 spinning wheel, 3 counter-spin.
  // finish = 1 obsidian, 2 enchanted enamel, 3 bright script.
  function put(
    g,
    color,
    motion = 0,
    finish = 0,
    x = 0,
    y = 0,
    z = 0,
    w = 1,
    h = 1,
    d = 1,
    roll = 0,
  ) {
    pose.position.set(x, y, z)
    pose.rotation.z = roll
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    parts.push({ g, color: new T.Color(color), matrix: pose.matrix.clone(), motion, finish })
  }
  function hoop(radius, width, z, tint, motion = 0, finish = 0) {
    put(new T.TorusGeometry(radius, width, low ? 4 : 6, facets), tint, motion, finish, 0, 0, z)
  }
  // Bronze eyelids slide around a stiff sapphire iris. Keep only the
  // heavily curved hoops fully round; the fluted bezel benefits from facets.
  for (let j = 0; j < 12; j++) {
    const angle = (tau * j) / 12
    const leaf = blade(
      [0.4, -0.084, 0.805],
      [0.523, 0.142, 0.741],
      [0.256, 0.763, 0.372],
      0.119,
      low ? 2 : 4,
    )
    put(leaf, j % 2 ? 0x806045 : 0x514968, 7, 0, 0, 0, 0, 1, 1, 1, angle)
    put(
      jewel,
      pale,
      7,
      0,
      0.472 * cos(angle),
      0.472 * sin(angle),
      0.801,
      0.031,
      0.081,
      0.034,
      angle - 0.91,
    )
  }
  put(round, ink, 0, 1)
  hoop(0.856, 0.066, 0.093, copper)
  hoop(0.913, 0.019, 0.09, pale)
  hoop(0.637, 0.026, 0.626, rim)
  hoop(0.577, 0.013, 0.693, pale)
  hoop(0.442, 0.022, 0.776, gold)
  hoop(0.39, 0.009, 0.81, glow, 0, 2)
  // A segmented gold solar dial surrounds the bright centre.
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const port = (r, z, w, h, tint, motion = 0, finish = 0) =>
      put(jewel, tint, motion, finish, r * sin(a), r * cos(a), z, w, h, w, -a)
    port(
      0.505,
      0.745,
      0.018,
      i % 3 === 0 ? 0.07 : 0.026,
      i % 3 === 0 ? glow : pale,
      3,
      i % 3 === 0 ? 3 : 0,
    )
    if (i % 3 !== 0) continue
    port(0.76, 0.494, 0.102, 0.185, steel)
    port(0.758, 0.563, 0.039, 0.122, pale)
    port(0.768, 0.594, 0.024, 0.052, violet, 0, 2)
    if (!low) {
      port(0.697, 0.628, 0.018, 0.043, glow, 0, 2)
      port(0.935, 0.102, 0.034, 0.087, rim)
    }
  }
  // Serrated plumes are articulated in pairs around their pauldrons.
  for (const side of [-1, 1]) {
    const gem = (color, x, y, z, w, h, d, r = 0, move = 0, finish = 0) =>
      put(jewel, color, move, finish, side * x, y, z, w, h, d, side * r)
    const shape = (color, x0, y0, z0, x1, y1, z1, x2, y2, z2, width, move = 0, finish = 0) => {
      put(
        blade([side * x0, y0, z0], [side * x1, y1, z1], [side * x2, y2, z2], width, low ? 4 : 6),
        color,
        move,
        finish,
      )
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.51 - i * 0.21
      const length = 2.35 - i * 0.15
      const lift = 1.33 - i * 0.525
      const z = -0.36 + i * 0.05
      shape(
        i % 2 ? steel : ink,
        0.7,
        y * 0.58,
        0.02,
        1.65,
        y * 0.6 - 0.56,
        z,
        length,
        lift,
        -0.68,
        0.181,
        1,
      )
      shape(
        i === 0 ? gold : opal,
        0.76,
        y * 0.65,
        0.081,
        1.61,
        y * 0.6 - 0.52,
        z + 0.1,
        length,
        lift,
        -0.63,
        0.053,
        1,
      )
      shape(
        glow,
        0.87,
        y * 0.54,
        0.08,
        1.64,
        y * 0.55 - 0.54,
        z + 0.22,
        length - 0.18,
        lift * 0.81,
        -0.41,
        0.017,
        1,
        2,
      )
    }
    shape(rim, 0.81, 0.04, 0.1, 1.53, 0.51, 0.13, 2.28, 1.39, -0.52, 0.113, 1)
    shape(steel, 0.87, -0.12, 0.18, 1.32, 0.21, 0.27, 1.46, 0.89, 0.15, 0.149, 1)
    gem(gold, 1.03, 0.076, 0.147, 0.23, 0.51, 0.15, -0.3, 1)
    gem(violet, 1.03, 0.076, 0.264, 0.111, 0.27, 0.09, -0.3, 1, 2)
    // A hinged ivory collar and an outer fan of gilt pins capture the
    // rotating armature. Their angular velocity follows the wheel, not the wing.
    for (let i = 0; i < 5; i++) {
      const a = 0.38 + i * 0.315
      const r = boss ? 1.47 : 1.06
      gem(steel, r * sin(a), r * cos(a), -0.44, 0.06, 0.14, 0.08, -a, 2)
      gem(pale, r * sin(a), r * cos(a), -0.38, 0.029, 0.1, 0.04, -a, 2, 2)
      if (!low) {
        gem(copper, 0.58 + i * 0.071, -0.6 + i * 0.174, 0.54, 0.065, 0.107, 0.08, -0.35)
        gem(pale, 0.58 + i * 0.071, -0.6 + i * 0.174, 0.6, 0.031, 0.075, 0.039, -0.35)
      }
    }
    shape(steel, 0.36, -0.86, 0.16, 1.28, -0.38, 0.37, 1.44, 0.44, 0.02, 0.153, 1)
    shape(pale, 0.36, -0.86, 0.24, 1.28, -0.38, 0.46, 1.44, 0.44, 0.08, 0.045, 1)
    // Curved lower prongs and inset gilt wire support the orb.
    shape(ink, 0.03, -1.11, 0.056, 0.85, -0.75, 0.86, 0.8, 0.32, 0.46, 0.23)
    shape(rim, 0.02, -1.12, 0.103, 0.88, -0.67, 1.07, 0.81, 0.33, 0.47, 0.059)
    shape(gold, 0.1, -0.91, 0.12, 0.85, -0.97, 0.82, 1.064, -0.4, 0.14, 0.065)
    shape(steel, 0.28, 0.7, 0.47, 0.94, 0.64, 0.56, 0.98, 1.33, 0.07, 0.16)
    shape(pale, 0.32, 0.76, 0.53, 0.92, 0.72, 0.53, 0.975, 1.33, 0.096, 0.035)
    if (boss) {
      shape(gold, 0.11, -0.93, 0.25, 0.74, -1.06, 0.48, 0.74, -1.55, 0.09, 0.085)
      gem(glow, 0.74, -1.69, 0.089, 0.062, 0.13, 0.05, 0, 0, 3)
      // Crown forks and a second pair of downward swept blades are unique
      // to the regent. Their tips pulse when the core charges a projectile.
      for (let j = 0; j < 3; j++) {
        const x = 1.68 + j * 0.286,
          y = -1.72 + j * 0.28
        shape(ink, 0.82, -0.22, -0.45, 1.45, -0.37, -0.44, x, y, -0.68, 0.18, 1)
        shape(gold, 0.85, -0.22, -0.32, 1.45, -0.37, -0.27, x, y, -0.66, 0.049, 1)
        gem(glow, x, y - 0.13, -0.68, 0.055, 0.12, 0.055, 0, 1, 3)
      }
      shape(copper, 0.41, 0.71, 0.3, 0.37, 1.25, 0.16, 0.67, 1.75, -0.13, 0.169)
      shape(pale, 0.41, 0.71, 0.38, 0.37, 1.25, 0.26, 0.67, 1.75, -0.11, 0.056)
      gem(rim, 0.297, 1.24, 0.23, 0.105, 0.31, 0.1, -0.21)
      gem(glow, 0.32, 1.44, 0.23, 0.053, 0.154, 0.061, -0.2, 0, 2)
    }
  }
  put(jewel, rim, 0, 0, 0, -0.915, 0.46, 0.188, 0.445, 0.134)
  put(jewel, glow, 0, 3, 0, -0.921, 0.571, 0.09, 0.28, 0.058)
  put(jewel, rim, 0, 0, 0, 0.94, 0.31, 0.175, boss ? 0.65 : 0.343, 0.14)
  put(jewel, glow, 0, 3, 0, boss ? 1.25 : 0.987, 0.418, 0.096, boss ? 0.45 : 0.186, 0.094)

  // Twin ventral lancets, fluted pauldrons and an articulated blade crest.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const end = 0.37 + i * 0.263,
        drop = -1.937 + i * 0.311
      const fin = blade(
        [0.071 * side, -0.78, 0.24],
        [0.246 * side, -1.172, 0.318],
        [side * end, drop, -0.277],
        0.139 - i * 0.016,
        low ? 2 : 4,
      )
      put(fin, i === 1 ? copper : ink, 4)
      put(
        jewel,
        i === 1 ? glow : pale,
        4,
        2,
        side * end * 0.7,
        drop * 0.81,
        0.129,
        0.04,
        0.217,
        0.064,
        side * end * 0.36,
      )
    }
    const top = boss ? 1.937 : 1.39
    put(
      blade(
        [0.327 * side, 0.674, 0.329],
        [1.04 * side, 1.13, -0.106],
        [0.949 * side, top, -0.505],
        0.178,
        low ? 3 : 5,
      ),
      steel,
    )
    put(
      blade(
        [0.884 * side, 0.064, 0.216],
        [1.421 * side, 0.861, 0.134],
        [1.734 * side, 1.495, -0.027],
        0.209,
        low ? 3 : 5,
      ),
      ink,
      1,
    )
    put(jewel, glow, 1, 3, 1.323 * side, 0.79, 0.218, 0.068, 0.463, 0.068, -side * 0.501)
    if (boss) put(jewel, rim, 0, 0, side * 0.918, 1.552, -0.198, 0.11, 0.314, 0.108, side * 0.133)
  }
  const radius = boss ? 1.62 : 1.17
  hoop(radius - 0.106, 0.013, -0.42, rim, 2)
  hoop(radius + 0.081, 0.008, -0.42, glow, 2, 2)
  const glyph = new T.PlaneGeometry(1, 1)
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20
    function stroke(x, y, angle, len) {
      put(
        glyph,
        glow,
        2,
        3,
        (radius + y) * sin(a) + x * cos(a),
        (radius + y) * cos(a) - x * sin(a),
        -0.423,
        0.015,
        len,
        0.019,
        angle - a,
      )
    }
    stroke(0, 0, 0, 0.134)
    stroke(i % 2 ? 0.028 : -0.028, 0.028, i % 2 ? -0.88 : 0.88, 0.076)
    if (i % 3) stroke(0.02, -0.031, 0.9, 0.073)
    if (boss && i % 2 === 0) {
      put(jewel, ink, 3, 0, 1.97 * sin(a), 1.97 * cos(a), -0.6, 0.105, 0.294, 0.12, -a)
      put(jewel, pale, 3, 2, 1.97 * sin(a), 1.97 * cos(a), -0.51, 0.045, 0.172, 0.045, -a)
    }
  }
  if (boss) put(sculpt(low).geometry('crown'), 0x9260ec, 9, 13)
  const g = assembleStatic(parts)
  const labels = new T.BufferAttribute(new Uint8Array(4 * g.attributes.position.count), 4)
  let offset = 0
  for (const { g: part, motion, finish } of parts) {
    if (finish === 13) {
      labels.array.set(part.attributes.panel.array, offset * 4)
      offset += part.attributes.position.count
    } else
      for (let i = 0; i < part.attributes.position.count; i++)
        labels.setXY(offset++, motion, finish)
  }
  g.setAttribute('panel', labels)
  return g
}

function enamel(boss) {
  const material = new T.MeshStandardMaterial({
    roughness: 0.28,
    metalness: 0.49,
    side: T.DoubleSide,
    vertexColors: true,
  })
  material.customProgramCacheKey = () => (boss ? 'regent' : 'warden')
  material.onBeforeCompile = (shader) => {
    const linked = `
      varying vec4 status;
      varying float fury;
      varying vec3 crystal;
      varying float enamel;
      varying vec2 vein;
    `
    shader.vertexShader =
      linked +
      `
      attribute vec4 panel;
      attribute vec4 state;
      attribute float rage;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      vec3 moved = position;
      status=state;
      fury=rage;
      enamel=panel.y;
      vein=panel.zw/255.;
      crystal=position/.89;
      float time=state.w;
      float flex=state.x*(1.-state.y);
      float side=sign(position.x);
      float reach=abs(position.x);
      if(panel.x>10.5) {
        // Progressive tail bend propagated from the spine to its tip.
        float lag=max(0.,-position.z-.72);
        moved.x+=lag*(.19+.08*flex)*sin(time*2.47-1.8*lag);
        moved.y+=lag*.147*cos(time*2.52-1.25*lag);
      } else if(panel.x>8.5){
        float angle=time*(.117+.079*rage);
        mat2 drift=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        moved.xy=drift*moved.xy*(.955+.12*flex+.02*sin(time*2.3));
        objectNormal.xy=drift*objectNormal.xy;
      } else if(panel.x>7.5){
        // A ray passes the beat through its entire foil. The gills and
        // cephalic fins move much less than the wing's trailing edge.
        float span=smoothstep(.63,2.85,reach);
        float phase=time*3.43-1.26*reach+position.z*.67;
        moved.y+=span*(.56*sin(phase)+.39*flex);
        moved.z+=span*.19*cos(phase);
        objectNormal.x+=side*span*.42*cos(phase)*objectNormal.y;
      } else if(panel.x>6.5) {
        float a=.19*sin(time*1.52)+flex*.41;
        mat2 close=mat2(cos(a),sin(a),-sin(a),cos(a));
        moved.xy=close*moved.xy*(1.-.14*flex);
        objectNormal.xy=close*objectNormal.xy;
      } else if(panel.x>5.5){
        float curl=max(0.,-position.y-.76);
        moved.z+=curl*(.18*sin(time*2.4+side*.4)+.43*flex);
        moved.y+=curl*(.09*sin(time*2.4+side*.4)+.26*flex);
      } else if(panel.x>4.5){
        // Pivot below the ear so that fangs stay fixed to the upper muzzle.
        float angle=(.092+.339*flex+.063*sin(time*2.67))*smoothstep(.16,.87,position.z);
        mat2 jaw=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec2 pin=vec2(-.255,.421);
        moved.yz=jaw*(moved.yz-pin)+pin;
        objectNormal.yz=jaw*objectNormal.yz;
      } else if(panel.x>3.5){
        float bias=max(0.,-.14-moved.y);
        moved.x+=sin(time*3.5+moved.y*2.)*.099*bias;
        moved.y+=.042*sin(time*2.48+position.x*2.7)*bias;
        moved.z+=bias*(.061*flex+.05*cos(time*3.47+moved.y*2.));
      } else if(panel.x>.5){
        // A shoulder beat followed by a delayed wrist rotation. All
        // edges sharing a point get the same bend, including wing inlay.
        float angle=panel.x<2.5?time*.66:-time*.42;
        vec2 pivot=vec2(0.);
        if(panel.x<1.5){
          float hand=smoothstep(1.16,2.81,reach);
          float beat=time*3.38-.72*hand;
          float flap=sin(beat);
          moved.z+=hand*(.42*cos(beat)-.31*flex);
          moved.x-=side*hand*.139*(1.-flap);
          angle=side*(.206*flap+.178*flex-.107*state.z+.098*hand*sin(beat-.67));
          pivot=vec2(.59*side,-.12);
        }
        mat2 rotation=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        moved.xy=rotation*(moved.xy-pivot)+pivot;
        objectNormal.xy=rotation*objectNormal.xy;
      }
    `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=moved;')
    shader.fragmentShader =
      linked +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        if(enamel>4.5 && enamel<7.5) roughnessFactor=.55;
        if(enamel>10.5 && enamel<11.5) roughnessFactor=.84;
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
           if(enamel>4.5) metalnessFactor = enamel>7.5 && enamel<8.5 ? .28 : .055;
          `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float clock=status.w;
      float charge=status.x*(1.-status.y);
      vec3 ice=vec3(.32,1.4,2.4);
      vec3 hot=vec3(2.8,.041,.014);
      vec3 hue=${boss ? 'vec3(1.86,.24,.62)' : 'vec3(.69,.085,2.9)'};
      hue=mix(hue,hot,charge);
      float rim=1.-abs(dot(normal,normalize(vViewPosition))); rim*=rim;
      // Soft directional kick on burnished metal, even during moonless play.
      float key=pow(max(dot(normal,normalize(vec3(-.6,.69,.49))),0.),7.);
      outgoingLight+=diffuseColor.rgb*(.123+.52*key)+rim*vec3(.098,.125,.215);
      float shell=1.-smoothstep(.12,.73,length(fwidth(vein)*18.));
      if(enamel>.5 && enamel<1.5){
        float r=length(crystal.xy);
        float a=atan(crystal.y,crystal.x+.000001);
        float noise=.48+.2*cos(a*7.+clock+sin(r*20.-clock))+.28*sin(a*5.-r*24.+clock*2.);
        float iris=1.-smoothstep(.4,.47,r);
        float pupil=1.-smoothstep(.148,.17,abs(crystal.x)+abs(crystal.y)*.39);
        float spark=exp(-abs(crystal.x*crystal.y)*245.);
        vec3 gas=hue*(.065+.53*noise)*(.13+iris*1.7);
        vec3 sheen=vec3(.23,.31,.59)*(pow(max(0.,normal.y),3.)+rim);
        outgoingLight=gas+sheen+iris*(pupil*(.5+hue*.32)+spark*hue*.14)+.026*vec3(1.,.45,2.);
        // Fine spokes under the glass, with an eclipse closing over the iris.
        float rays=sin(a*38.+2.1*sin(r*22.-clock))*.5+.5;
        float slit=1.-smoothstep(.101,.124,abs(crystal.x)+abs(crystal.y)*.271);
        outgoingLight*=1.-.33*iris*rays;
        outgoingLight=mix(outgoingLight,hue*.015,slit*iris*(1.-.42*status.x));
        outgoingLight+=vec3(1.9,1.72,1.5)*(1.-smoothstep(.044,.081,length(crystal.xy-vec2(-.168,.192))));
      } else if(enamel>12.5){
        // Dense sections of the broken aureole flare in sequence. These
        // markings remain behind the body, leaving the projectile path clear.
        float head=fract(vein.x+.6*clock);
        float spark=smoothstep(.64,.99,head);
        outgoingLight=mix(diffuseColor.rgb*(.49+spark*1.13),vec3(2.71,.157,.031),charge);
        outgoingLight+=vec3(1.39,1.02,.44)*spark*charge;
      } else if(enamel>11.5) {
        float chord=vein.y;
        float rib=vein.x*41.+.73*sin(chord*4.2);
        float groove=smoothstep(.82,.99,cos(rib*6.283));
        outgoingLight*=.88+.29*groove*shell;
        float dots=length(fract(vein*vec2(24.,9.))-.5);
        float pearlescence=1.-smoothstep(.075,.34,dots);
        outgoingLight+=vec3(.003,.16,.26)*smoothstep(.6,1.,chord)+rim*vec3(.061,.32,.51);
        outgoingLight+=shell*vec3(.047,.23,.241)*pearlescence;
      } else if(enamel>10.5) {
        // Down and guard hairs follow each lock's local coordinates.
        float shaft=vein.x*22.+1.1*cos(5.4*vein.y+4.*vein.x);
        float barb=cos(6.283*shaft+.34*sin(91.*vein.y));
        outgoingLight*=.89+.2*vein.y+.2*shell*barb;
        outgoingLight+=diffuseColor.rgb*rim*(.46+.24*shell*barb);
      } else if(enamel>9.5){
        vec2 p=vein*2.-1.;
        float dist=length(p);
        float strand=sin(26.*atan(p.y,p.x+.0001)+1.94*sin(17.*dist));
        float wet=1.-smoothstep(.78,.96,dist);
        float ring=1.-smoothstep(.025,.128,abs(dist-.58));
        float slit=abs(p.x)*1.37+abs(p.y)*.469;
        float iris=1.-smoothstep(.32-.19*charge,.452-.177*charge,slit);
        float gleam=1.-smoothstep(.117,.272,length(p-vec2(-.264,.33)));
        vec3 light=mix(pow(diffuseColor.rgb,vec3(1.74))*1.11,vec3(2.52,.394,.022),charge);
        outgoingLight=mix(vec3(.007,.013,.024),light*(.68-.31*p.y+.21*shell*strand+.486*ring),wet*(1.-iris));
        outgoingLight+=vec3(2.23,2.47,3.41)*gleam+.18*rim*light;
      } else if (enamel>4.5) {
        // Texture the raised geometry in rest space. Fade the secondary
        // frequency before it aliases on distant or undersampled feathers.
        float lateral=abs(vein.x-.5)*2.;
        float grain=vein.y*19.-lateral*3.8;
        if(enamel>5.5) grain=vein.y*14.+lateral*.31;
        if(enamel>6.5) {
          vec2 tile=vein*vec2(18.,12.);
          grain=tile.y-.29*cos(tile.x*3.14159+3.14159*floor(tile.y));
        }
        float fade=1.-smoothstep(.14,.65,fwidth(grain));
        float stripe=.5+.5*cos(grain*6.283);
        float ridge=1.-smoothstep(.024,.11,lateral);
        outgoingLight*=.96+fade*(.26*stripe-.24);
        if(enamel<5.5) {
          outgoingLight+=diffuseColor.rgb*ridge*fade*.39;
          outgoingLight*=.68+.32*smoothstep(.05,.89,vein.y);
          float cut=smoothstep(.73,.978,cos(vein.y*29.-lateral*3.));
          outgoingLight*=1.-.29*cut*smoothstep(.53,.91,lateral)*shell;
        }
        if(enamel>8.5){
          float marrow=1.-smoothstep(.13,.69,abs(vein.y-.53));
          float vessel=1.-smoothstep(.0,.077,abs(vein.x-.25-.24*vein.y-.019*sin(vein.y*41.)));
          outgoingLight+=diffuseColor.rgb*marrow*(.53+.35*stripe*fade)+hot*.32*charge;
          outgoingLight*=1.-vessel*fade*.42;
        } else if(enamel>7.5) outgoingLight+=vec3(.12,.38,.55)*rim+.17*key;
      } else if(enamel>3.5) {
        outgoingLight=mix(diffuseColor.rgb*(1.52+.2*sin(clock*3.+crystal.y*3.)),hot,status.x*.94);
      } else if(enamel>1.5) {
        outgoingLight=diffuseColor.rgb*(enamel>2.5?2.15:.74)+hue*(.25+.78*status.x);
      }
      float wave=smoothstep(.14,.84,1.-abs(2.*fract(crystal.y*.34+charge-.12)-1.));
      outgoingLight+=hot*(.068+.22*wave)*(fury+.6*charge)*(.06+rim);
      outgoingLight=mix(outgoingLight,outgoingLight*.4+ice*(rim+.29),status.y);
      // A hit catches the silhouette without bleaching the entire creature.
      outgoingLight+=status.z*(.11+.96*rim)*vec3(1.78,1.32,.71);
      #include <opaque_fragment>
    `,
        )
  }
  return material
}

export function wardens(root, low, boss) {
  const wildlife = !boss && groundArt(root, low)
  const material = enamel(boss)
  const max = boss ? 1 : 2
  const phase = new WeakMap()
  const batches = new Map()
  let previous = 0
  // Share one shader across all regions. Hidden batches do not submit draws.
  for (const { id } of gates) {
    const g = id === 'crown' ? armour(boss, low) : beast(id, boss, low)
    const mesh = new T.InstancedMesh(g, material, max)
    const state = new T.InstancedBufferAttribute(new Float32Array(4 * max), 4)
    g.setAttribute('state', state.setUsage(T.DynamicDrawUsage))
    const rage = new T.InstancedBufferAttribute(new Uint8Array(max), 1, true)
    g.setAttribute('rage', rage.setUsage(T.DynamicDrawUsage))
    mesh.name = id + (boss ? ' boss' : ' wardens')
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.visible = false
    root.add(mesh)
    batches.set(id, mesh)
  }
  const pose = new T.Object3D()
  return (time, battle, p) => {
    const elapsed = time - previous
    previous = time
    if (wildlife) wildlife(time, battle, p)
    for (const mesh of batches.values()) mesh.count = 0
    for (let i = 0; i < battle.enemies.length; i++) {
      const e = battle.enemies[i]
      if (!e.alive || e.ground || !!e.boss !== boss) continue
      const dx = p.x - e.x,
        dy = p.y + 1.6 - e.y,
        dz = p.z - e.z
      const range = Math.hypot(dx, dy, dz)
      if (range > (low ? 65 : 95)) continue
      const mesh = batches.get(e.gate.id)
      if (!mesh || mesh.count === max) continue
      const state = mesh.geometry.attributes.state
      const yaw = Math.atan2(dx, dz),
        pitch = Math.atan2(dy, Math.hypot(dx, dz))
      pose.position.set(e.x, e.y, e.z)
      pose.rotation.set(-pitch, yaw, 0.07 * sin(time * 1.6 + i), 'YXZ')
      pose.scale.setScalar((boss ? 1.59 : 1) * (1 - 0.08 * e.hit))
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count, pose.matrix)
      const step = (phase.get(e) ?? i * 1.86) + elapsed * (e.frozen > 0 ? 0.077 : 1)
      phase.set(e, step)
      const rage = mesh.geometry.attributes.rage
      const fury = e.enraged ? 1 : 0
      if (rage.getX(mesh.count) !== fury) {
        rage.setX(mesh.count, fury)
        rage.needsUpdate = true
      }
      state.setXYZW(mesh.count++, e.charge, Math.min(1, e.frozen * 5), e.hit, step)
    }

    for (const mesh of batches.values()) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        // Keep both the main view and the reflection pass eligible for culling.
        mesh.computeBoundingSphere()
        mesh.boundingSphere.radius += 1.6 // leave room for shader-driven wings
        mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.state.needsUpdate = true
      }
    }
  }
}
