import * as T from 'three'
import { beast } from './beast-forms.js'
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
  const round = new T.SphereGeometry(0.89, low ? 18 : 32, low ? 12 : 24)
  const jewel = new T.OctahedronGeometry(1)
  const facets = low ? 28 : 48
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

  const radius = boss ? 1.62 : 1.17
  hoop(radius - 0.106, 0.013, -0.42, rim, 2)
  hoop(radius + 0.081, 0.008, -0.42, glow, 2, 2)
  const glyph = new T.BoxGeometry(1, 1, 1)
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
  const g = assembleStatic(parts)
  const labels = new T.BufferAttribute(new Uint8Array(4 * g.attributes.position.count), 4)
  let offset = 0
  for (const { g: part, motion, finish } of parts) {
    for (let i = 0; i < part.attributes.position.count; i++) labels.setXY(offset++, motion, finish)
  }
  g.setAttribute('panel', labels)
  return g
}

function enamel(boss, clock) {
  const material = new T.MeshStandardMaterial({
    roughness: 0.28,
    metalness: 0.49,
    side: T.DoubleSide,
    vertexColors: true,
  })
  material.customProgramCacheKey = () => (boss ? 'regent' : 'warden')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.animTime = clock
    const linked = `
      varying vec4 status;
      varying vec3 crystal;
      varying float enamel;
      varying vec2 vein;
      uniform float animTime;
    `
    shader.vertexShader =
      linked +
      `
      attribute vec4 panel;
      attribute vec4 state;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      vec3 moved = position;
      status=state;
      enamel=panel.y;
      vein=panel.zw/255.;
      crystal=position/.89;
      float time=state.w;
      if(panel.x>5.5){
        // The claws curl inwards in anticipation of a spell.
        float curl=max(0.,-position.y-.76);
        moved.z+=curl*(.16*sin(time*2.4)+.43*state.x);
        moved.y+=curl*(.06*sin(time*2.4)+.26*state.x);
      } else if(panel.x>4.5){
        moved.yz+=vec2(-.13,-.06)*max(0.,position.z-.34)*(state.x+.1+.09*sin(time*1.8));
      } else if(panel.x>3.5){
        moved.x+=sin(time*3.5+moved.y*2.)*.17*max(0.,-.3-moved.y);
      } else if(panel.x>.5) {
        float signX=sign(position.x);
        if(panel.x<1.5){
          // Let the outer feathers lag the shoulder slightly.
          moved.z+=.19*smoothstep(.72,2.5,abs(position.x))*sin(time*3.-abs(position.x));
        }
        float angle = panel.x<1.5 ? signX*(.145*sin(time*3.)+.24*state.x-.13*state.z) :
          (panel.x<2.5 ? time*.66 : -time*.42);
        mat2 rotation=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec2 pivot=panel.x<1.5 ? vec2(.72*signX,.0):vec2(.0);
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
        if(enamel>4.5 && enamel<7.5) roughnessFactor=.47;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float clock=animTime+status.w;
      vec3 ice=vec3(.32,1.4,2.4);
      vec3 hot=vec3(2.8,.041,.014);
      vec3 hue=${boss ? 'vec3(1.86,.24,.62)' : 'vec3(.69,.085,2.9)'};
      hue=mix(hue,hot,status.x);
      float rim=pow(max(0.,1.-abs(normal.z)),2.);
      // Soft directional kick on burnished metal, even during moonless play.
      float key=pow(max(dot(normal,normalize(vec3(-.6,.69,.49))),0.),7.);
      outgoingLight+=diffuseColor.rgb*(.26+.9*key)+rim*vec3(.15,.18,.27);
      if(enamel>.5 && enamel<1.5){
        float r=length(crystal.xy);
        float a=atan(crystal.y,crystal.x);
        float noise=.48+.2*cos(a*7.+clock+sin(r*20.-clock))+.28*sin(a*5.-r*24.+clock*2.);
        float iris=1.-smoothstep(.4,.47,r);
        float pupil=1.-smoothstep(.09,.15,abs(crystal.x)+abs(crystal.y)*.39);
        float spark=exp(-abs(crystal.x*crystal.y)*245.);
        vec3 gas=hue*(.065+.53*noise)*(.13+iris*1.7);
        vec3 sheen=vec3(.23,.31,.59)*(pow(max(0.,normal.y),3.)+rim);
        outgoingLight=gas+sheen+iris*(pupil*(3.+hue)+spark*hue*.64)+.026*vec3(1.,.45,2.);
        // Fine spokes under the glass, with an eclipse closing over the iris.
        float rays=sin(a*38.+2.1*sin(r*22.-clock))*.5+.5;
        float slit=1.-smoothstep(.056,.086,abs(crystal.x)+abs(crystal.y)*.26);
        outgoingLight*=1.-.33*iris*rays;
        outgoingLight=mix(outgoingLight,hue*.036,slit*iris*(.86-.74*status.x));
        outgoingLight+=vec3(1.6,1.2,.79)*(1.-smoothstep(.029,.05,length(crystal.xy-vec2(-.09,.12))));
      } else if (enamel>4.5) {
        // Texture the raised geometry in rest space. Fade the secondary
        // frequency before it aliases on distant or undersampled feathers.
        float lateral=abs(vein.x-.5)*2.;
        float grain=vein.y*19.-lateral*3.8;
        if(enamel>5.5) grain=vein.y*14.+lateral*.31;
        if(enamel>6.5) grain=vein.x*17.+abs(fract(vein.y*12.)-.5);
        float fade=1.-smoothstep(.14,.65,fwidth(grain));
        float stripe=.5+.5*cos(grain*6.283);
        float ridge=1.-smoothstep(.024,.11,lateral);
        outgoingLight*=.96+fade*(.28*stripe-.21);
        if(enamel<5.5) outgoingLight+=diffuseColor.rgb*ridge*fade*.46;
        if(enamel>8.5){
          float marrow=1.-smoothstep(.13,.69,abs(vein.y-.53));
          outgoingLight+=diffuseColor.rgb*marrow*(.53+.35*stripe*fade)+hot*.32*status.x;
        } else if(enamel>7.5) outgoingLight+=vec3(.12,.38,.55)*rim+.17*key;
      } else if(enamel>3.5) {
        outgoingLight=mix(diffuseColor.rgb*(1.52+.2*sin(clock*3.+crystal.y*3.)),hot,status.x*.94);
      } else if(enamel>1.5) {
        outgoingLight=diffuseColor.rgb*(enamel>2.5?2.15:.74)+hue*(.25+.78*status.x);
      }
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
  const clock = { value: 0 }
  const material = enamel(boss, clock)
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
    clock.value = time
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
