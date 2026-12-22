import * as T from 'three'
import { groundBeast } from './ground-beast.js'
import { territories } from './wildlife.js'
import { clamp, surface, prng, terrainSpacing } from './valley.js'

// The simulation uses continuous heights. Sample the rendered triangles
// near a beast instead, so hooves do not hover over the coarser mobile mesh.
function visualFloor(low) {
  const step = terrainSpacing(low)
  const cache = new Map()
  function vertex(x, z) {
    const key = x * 1024 + z
    if (!cache.has(key)) {
      if (cache.size >= 2048) cache.delete(cache.keys().next().value)
      cache.set(key, surface(x * step, z * step))
    }
    return cache.get(key)
  }
  function floor(x, z) {
    const u = x / step,
      v = z / step
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j
    const east = vertex(i + 1, j),
      south = vertex(i, j + 1)
    return a + b < 1
      ? vertex(i, j) * (1 - a - b) + east * a + south * b
      : vertex(i + 1, j + 1) * (a + b - 1) + east * (1 - b) + south * (1 - a)
  }
  return { floor, vertex, step }
}

// One deterministic, tiled texture for the five coats. R is combed guard
// hair, G distance to each follicle cluster, B distance to the seam between
// neighbours and A the tint of each patch. Compute these once and mip them
// together instead of running a cell-noise search per screen pixel.
function fibres() {
  const random = prng(7081)
  const values = new Float32Array(128 * 128)
  for (let i = 0; i < 1700; i++) {
    const x = random() * 128,
      y = Math.floor(random() * 128)
    const length = 7 + Math.floor(random() * 16)
    const bend = random() * 3 - 1.5,
      tint = (random() - 0.5) * 159
    for (let j = 0; j < length; j++) {
      const t = j / length
      const dx = x + t * bend + t * t * 1.32
      const row = ((y + j) & 127) * 128
      const strength = tint * (1 - Math.abs(2 * t - 1))
      const col = Math.floor(dx),
        part = dx - col
      values[row + (col & 127)] += strength * (1 - part)
      values[row + ((col + 1) & 127)] += strength * part
    }
  }
  const pixels = new Uint8Array(values.length * 4)
  const seeds = Array.from({ length: 64 }, () => [
    0.18 + random() * 0.64,
    0.18 + random() * 0.64,
    random(),
  ])
  for (let i = 0; i < values.length; i++) {
    const x = (i % 128) / 16,
      y = Math.floor(i / 128) / 16
    const u = Math.floor(x),
      v = Math.floor(y)
    let first = Infinity,
      second = Infinity,
      tint = 0
    for (let a = u - 1; a <= u + 1; a++)
      for (let b = v - 1; b <= v + 1; b++) {
        const seed = seeds[(b & 7) * 8 + (a & 7)]
        const d = (x - a - seed[0]) ** 2 + (y - b - seed[1]) ** 2
        if (d < first) {
          second = first
          first = d
          tint = seed[2]
        } else if (d < second) second = d
      }
    const r = Math.sqrt(first)
    pixels[i * 4] = clamp(Math.round(128 + values[i]), 0, 255)
    pixels[i * 4 + 1] = Math.min(255, r * 255)
    pixels[i * 4 + 2] = Math.min(255, (Math.sqrt(second) - r) * 320)
    pixels[i * 4 + 3] = Math.round(255 * tint)
  }
  const map = new T.DataTexture(pixels, 128, 128, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// A single program drives all five silhouettes. gait.zw is the local slope
// under the paws. state is charge, hit flash (negative for death), ice, strike.
const vertex = `
  attribute vec2 rig;
  attribute vec4 state;
  attribute vec4 gait;
  attribute vec4 motion;
  attribute vec4 feet;
  attribute vec3 anatomy;
  varying vec3 details;
  varying vec3 coat;
  varying vec2 strand;
  varying vec4 effects;
  varying float finish;
  uniform float clock;
  mat2 bend(float t){
    float c=cos(t),s=sin(t);
    return mat2(c,s,-s,c);
  }
`

const pose = `
  #include <beginnormal_vertex>
  vec3 moved=position;
  coat=position;
  details=vec3(anatomy.x, (abs(position.x)-anatomy.z)*23., (position.y-anatomy.y-.048)*29.);
  strand=rig.x>3.5 ? vec2(position.x+position.z*.8,position.y)
    : vec2(position.x*.72+position.y+sin(position.z*8.+position.y*7.)*.037,position.z+position.x*.31);
  if(position.z>1.02)strand=vec2(position.x,position.y+.71*position.z);
  effects=state;
  finish=rig.y;
  float breath=sin(clock*2.6+instanceMatrix[3].x)*(1.-state.z);
  float rush=gait.y;
  float trot=motion.y;
  float crouch=state.x;
  float pounce=state.w;
  bool ram=anatomy.x==1.;
  bool lynx=anatomy.x==2.;
  bool stag=anatomy.x==0.;
  float shoulder=smoothstep(.56,1.24,moved.y);
  float roll=trot*motion.x*(.014+rush*.024);
  float flex=sin(clock*2.18+instanceMatrix[3].z)*(1.-state.z);
  float leap=lynx ? sin(3.14159265*pounce) : 0.;
  float front=smoothstep(-.9,.82,moved.z);
  // A visible rib-cage breath at rest, weight transfer onto the planted diagonal.
  moved.x+=shoulder*(front-.5)*roll;
  moved.x*=1.+.026*breath*shoulder*(1.-smoothstep(.45,1.05,position.z));
  float rise=.018*breath-trot*(.032+.026*rush)*motion.z;
  float drop=rise-crouch*(.077+.186*front)+pounce*(.07+.138*front);
  if(ram)drop-=front*pounce*.35;
  if(lynx)drop-=crouch*.09;
  float thrust=pounce*(.082+.17*front)-crouch*.095;
  if(rig.x>3.5){
    bool fore=rig.x<5.5;
    // Opposite limbs meet in diagonal pairs. In the stance half-cycle a
    // paw travels backwards at the body's ground speed, then lifts to swing.
    float pair=(rig.x==4.||rig.x==7.)?1.:-1.;
    float swing=max(0.,-pair*motion.x);
    float advance=pair*gait.x;
    float lift=swing*swing*((stag?.216:.17)+.14*rush)*trot;
    float low=1.-smoothstep(.11,1.125,position.y);
    float joint=sin(low*3.14159265);
    float fold=(fore?-1.:1.)*(.083*trot*swing+crouch*.139)*joint;
    // Front paw reaches as the head swings across the target.
    if(!ram&&!lynx)moved.x += (rig.x==4.?-.14:.035)*low*pounce;
    moved.z+=mix(thrust,advance,low)+fold;
    moved.y+=mix(drop,lift+feet[int(rig.x)-4],low);
    // A lifted pastern flexes under the carpus and extends before contact.
    moved.z-=(fore?.094:.044)*swing*trot*(1.-smoothstep(.06,.36,position.y));
    if(lynx){
      moved.z+=(fore?.46:-.38)*low*leap;
      moved.y+=low*leap*(fore?.21:.11);
    }else if(!ram){
      moved.z+=(fore?(rig.x==4.?.52:.22):-.22)*low*pounce;
      moved.y+=low*pounce*(fore?(rig.x==4.?.41:.21):.04);
    }
    objectNormal.yz=bend(-advance*joint)*objectNormal.yz;
  }else{
    if(rig.x>2.5){
      float tail=max(0.,-position.z-.81);
      moved.x+=sin(1.9*clock+tail*1.72+instanceMatrix[3].z)*tail*.22*(1.-state.z);
      moved.y+=tail*(.07*breath+.14*trot+.14*flex*flex-crouch*.22);
      objectNormal.xz=bend(.21*tail*flex)*objectNormal.xz;
    }else if(rig.x>.5){
      if(rig.x>1.5){
        mat2 jaw=bend(.034+.515*crouch+.37*pounce+.037*breath);
        vec2 hinge=vec2(anatomy.y-.149,1.14);
        moved.yz=jaw*(moved.yz-hinge)+hinge;
        objectNormal.yz=jaw*objectNormal.yz;
      }
      // Pin ears back during an attack without bending the horn roots.
      if(rig.y==0. && moved.z>.72 && moved.z<1.09){
        float ear=smoothstep(.23,.54,position.y-anatomy.y);
        moved.z-=ear*(.119*crouch+.038*flex);
        moved.y-=ear*.134*crouch;
      }
      mat2 nod=bend(.052*trot*motion.w+.033*breath+.38*crouch+(ram?.58:-.18)*pounce-.29*max(0.,state.y));
      moved.yz=nod*(moved.yz-vec2(1.205,.568))+vec2(1.205,.568);
      objectNormal.yz=nod*objectNormal.yz;
      mat2 sweep=bend((!ram&&!lynx ? .19*crouch-.32*pounce : 0.)+.033*flex*(1.-rush)-roll*.55);
      moved.xz=sweep*(moved.xz-vec2(0.,.72))+vec2(0.,.72);
      objectNormal.xz=sweep*objectNormal.xz;
    }
    moved.y+=drop;
    moved.z+=thrust;
  }
  float death=max(0.,-state.y);
  moved.y+=.35*leap;
  moved.y*=1.-.83*death*death;
  moved.y+=dot(gait.zw,moved.xz)*(1.-.32*smoothstep(.14,1.4,moved.y));
`
function fur(clock) {
  const hairs = fibres()
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.72,
    metalness: 0.09,
  })
  material.customProgramCacheKey = () => 'vale-wildlife'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.uniforms.hairs = { value: hairs }
    shader.vertexShader =
      vertex +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', pose)
        .replace('#include <begin_vertex>', 'vec3 transformed=moved;')
    shader.fragmentShader =
      `
      varying vec3 coat;
      varying vec3 details;
      varying vec2 strand;
      varying vec4 effects;
      varying float finish;
      uniform sampler2D hairs;
    ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=finish<.5?.83:finish>2.5?.235:.39;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      vec3 fire=vec3(2.9,.116,.014);
      vec3 glint=vec3(.26,.34,.51)*rim;
      float keyLight=pow(max(dot(normal,vec3(-.46,.66,.59)),0.),6.);
      if(finish<.5){
        vec4 tufts=texture2D(hairs,strand*vec2(.82,1.14));
        vec2 skin=vec2(coat.z-abs(coat.x)*.39,coat.y+abs(coat.x)*.23);
        skin+=.012*sin(skin.yx*33.+skin.xy*7.)+.019*(tufts.r-.5);
        vec4 fur=texture2D(hairs,skin*vec2(.91,1.4));
        float hair=.64*tufts.r+.36*fur.r;
        float mask=(1.-smoothstep(.64,1.05,coat.z))*smoothstep(.25,.8,coat.y);
        float back=smoothstep(1.11,1.46,coat.y);
        float flank=mask*(1.-back);
        float spotRadius=fur.g+.052*(tufts.r-.5);
        vec3 tint=diffuseColor.rgb;
        if(details.x<.5){
          float spot=1.-smoothstep(.11,.236,spotRadius);
          outgoingLight*=1.+.56*(hair-.5);
          outgoingLight+=flank*spot*fur.a*vec3(.86,.58,.28);
        }else if(details.x<1.5){
          // Wool gathers in scallops below the circular horn.
          outgoingLight*=.85+.21*tufts.g+.25*fur.b;
          outgoingLight+=mask*vec3(.12,.067,.026)*fur.b;
        }else if(details.x<2.5){
          float rosette=smoothstep(.135,.216,spotRadius)*(1.-smoothstep(.24,.386,spotRadius));
          outgoingLight*=1.-flank*rosette*.91;
          outgoingLight+=flank*vec3(.162,.067,.29)*(1.-smoothstep(.06,.164,spotRadius))*fur.a;
        }else if(details.x<3.5){
          float ash=1.-smoothstep(.02,.133,fur.b);
          outgoingLight*=.68+.46*fur.a;
          outgoingLight+=mask*ash*tufts.g*vec3(2.7,.207,.024)*(.28+1.7*effects.x);
        }else{
          outgoingLight*=1.-mask*back*.47;
          outgoingLight+=flank*vec3(.127,.243,.28)*tufts.g;
        }
        outgoingLight*=.38+1.14*hair+.108*fur.a;
        outgoingLight+=rim*(.072+.32*hair)*(.5*sqrt(tint)+vec3(.27,.32,.39));
        outgoingLight+=keyLight*hair*sqrt(tint)*.22;
      }else if(finish>4.5){
        outgoingLight=diffuseColor.rgb*.182;
      }else if(finish>2.5&&finish<3.5){
        // A shaded limbal ring, pupil and tiny corneal reflection, all on
        // the surface of the eye. No separate billboards or luminous dots.
        vec2 eye=details.yz;
        eye.y-=.45*eye.x;
        float feline=1.-step(.5,abs(details.x-2.));
        float pupil=length(eye*mix(vec2(1.05,1.),vec2(1.85,.68),feline));
        float iris=1.-smoothstep(.65,1.27,length(eye));
        float shine=1.-smoothstep(.07,.243,length(eye-vec2(.19,.21)));
        vec3 hue=mix(diffuseColor.rgb,fire,effects.x);
        outgoingLight=glint*.17+iris*hue*(.03+1.86*smoothstep(.24,.44,pupil));
        outgoingLight+=2.4*shine*vec3(.78,.95,1.);
      }else if(finish>1.5&&finish<2.5){
        outgoingLight=mix(diffuseColor.rgb*2.18,fire,effects.x);
      }else{
        float polished=step(3.5,finish);
        outgoingLight+=glint*(.33+polished*.49)+(.049+.67*polished)*keyLight*vec3(1.,.82,.62);
      }
      outgoingLight+=.088*diffuseColor.rgb+rim*(vec3(.025,.034,.048)+effects.x*.84*fire);
      outgoingLight=mix(outgoingLight,outgoingLight*.34+vec3(.24,1.,2.3)*(.38+rim),effects.z);
      outgoingLight+=max(0.,effects.y)*(.17+1.12*rim)*vec3(1.39,.84,.56);
      if(effects.y<0.){
        float cut=coat.y+sin(coat.x*38.+coat.z*23.)*.12+effects.y*3.4;
        if(cut<0.)discard;
        outgoingLight+=vec3(1.6,.86,.25)*(1.-smoothstep(.0,.23,cut));
      }
      #include <opaque_fragment>
    `,
        )
  }
  return material
}

// One draw for every contact shadow. Match the local 3x3 cells exactly,
// including their diagonals, so the ellipse never cuts through a hillside.
function contact(step, capacity) {
  const geometry = new T.PlaneGeometry(3 * step, 3 * step, 3, 3).rotateX(-Math.PI / 2)
  const heights = new T.InstancedBufferAttribute(new Float32Array(16 * capacity), 16)
  geometry.setAttribute('heights', heights.setUsage(T.DynamicDrawUsage))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 gait;
      attribute mat4 heights;
      varying vec2 coord;
      void main(){
        coord=mat2(gait.x,gait.y,-gait.y,gait.x)*(position.xz+gait.zw)/vec2(.925,1.49);
        ivec2 cell=ivec2(round(vec2(uv.x,1.-uv.y)*3.));
        vec4 point=instanceMatrix*vec4(position,1.);
        point.y=heights[cell.y][cell.x]+.011;
        gl_Position=projectionMatrix*modelViewMatrix*point;
      }
    `,
    fragmentShader: `
      varying vec2 coord;
      void main(){
        float d=dot(coord,coord);
        gl_FragColor=vec4(.016,.011,.04,.74*(1.-smoothstep(.02,1.,d)));
      }
    `,
  })
  return { geometry, material }
}

export function groundArt(root, low) {
  const clock = { value: 0 }
  const material = fur(clock)
  const capacity = territories.length
  const batches = []
  function batch(name, g, m) {
    const mesh = new T.InstancedMesh(g, m, capacity)
    mesh.name = name
    mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const attribute of m === material ? ['state', 'gait', 'motion', 'feet'] : ['gait']) {
      g.setAttribute(
        attribute,
        new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(
          T.DynamicDrawUsage,
        ),
      )
    }
    batches.push(mesh)
    root.add(mesh)
    return mesh
  }
  const models = {}
  for (const id of new Set(territories.map(({ gate }) => gate.id))) {
    const body = groundBeast(id, low)
    const anatomy = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    for (let i = 0; i < capacity; i++) anatomy.setXYZ(i, ...body.userData.anatomy)
    body.setAttribute('anatomy', anatomy)
    models[id] = batch(id + ' prowlers', body, material)
  }
  const { floor, vertex, step } = visualFloor(low)
  const { geometry, material: shade } = contact(step, capacity)
  const shadows = batch('Paw shadows', geometry, shade)
  const spot = new T.Matrix4()
  const pose = new T.Object3D()
  const cache = new WeakMap()
  const range = (low ? 54 : 73) ** 2
  return (time, battle, p) => {
    clock.value = time
    for (const mesh of batches) {
      mesh.count = 0
      if (mesh !== shadows) mesh.geometry.setDrawRange(0, mesh.geometry.userData.coarse)
    }
    if (battle.wildlife)
      for (const e of battle.wildlife) {
        const group = models[e.gate.id]
        if (!group || group.count === capacity || shadows.count === capacity) continue
        const d = (p.x - e.x) ** 2 + (p.z - e.z) ** 2 + (p.y - e.floor) ** 2
        if (d > range) continue
        let state = cache.get(e)
        if (!state) {
          if (!e.alive) continue
          state = { lastX: Infinity, lastZ: Infinity, dead: null, grid: new Float32Array(16) }
          cache.set(e, state)
        }
        if (e.alive) state.dead = null
        else state.dead ??= time
        const fade = e.alive ? 0 : (time - state.dead) * 3.4
        if (fade >= 1) continue
        // One index stream per species. Keep its finer layer whenever one
        // group member is close, with hysteresis to avoid flicker at the edge.
        const detailRange = (low ? 15 : 23) + (state.near ? 3 : 0)
        state.near = d < detailRange * detailRange
        if (state.near) group.geometry.setDrawRange(0, group.geometry.index.count)
        // Cache probes in world coordinates. Turning in place only rotates
        // the sampled gradient; distant animals never need height queries.
        if ((state.lastX - e.x) ** 2 + (state.lastZ - e.z) ** 2 > 0.0625) {
          state.dx = clamp((floor(e.x + 0.68, e.z) - floor(e.x - 0.68, e.z)) / 1.36, -0.72, 0.72)
          state.dz = clamp((floor(e.x, e.z + 0.68) - floor(e.x, e.z - 0.68)) / 1.36, -0.72, 0.72)
          state.lastX = e.x
          state.lastZ = e.z
        }
        const yaw = e.yaw || 0,
          c = Math.cos(yaw),
          s = Math.sin(yaw)
        const dx = state.dx * c - state.dz * s,
          dz = state.dx * s + state.dz * c
        pose.position.set(e.x, floor(e.x, e.z), e.z)
        pose.rotation.y = yaw
        pose.updateMatrix()
        group.setMatrixAt(group.count, pose.matrix)
        const a = group.geometry.attributes
        const frozen = Math.min(1, (e.frozen || 0) * 5)
        a.state.setXYZW(group.count, e.charge || 0, fade ? -fade : e.hit || 0, frozen, e.lunge || 0)
        // Share stride values between the pose shader and the four terrain
        // probes. Keep a swinging paw's lift relative to its local surface.
        const stride = e.stride || 0,
          speed = e.speed || 0
        const sweep = Math.sin(stride),
          stroke = Math.cos(stride)
        const trot = T.MathUtils.smoothstep(speed, 0, 1.33) * (1 - frozen)
        const advance = stroke * (0.323 + 0.102 * stroke * stroke) * trot
        a.motion.setXYZW(group.count, sweep, trot, 1 - 2 * sweep * sweep, 2 * sweep * stroke)
        const plant = 1 - T.MathUtils.smoothstep(d, 16 ** 2, 30 ** 2)
        if (plant) {
          for (let k = 0; k < 4; k++) {
            const x = (k % 2 ? 1 : -1) * group.geometry.userData.pawWidth
            const z = (k < 2 ? 0.77 : -0.715) + (k === 0 || k === 3 ? advance : -advance)
            const y = floor(e.x + c * x + s * z, e.z - s * x + c * z)
            a.feet.array[4 * group.count + k] =
              plant * clamp(y - pose.position.y - dx * x - dz * z, -0.22, 0.22)
          }
        } else a.feet.setXYZW(group.count, 0, 0, 0, 0)
        a.gait.setXYZW(group.count++, advance, T.MathUtils.smoothstep(speed, 1.7, 6.5), dx, dz)
        const i = Math.floor(e.x / step),
          j = Math.floor(e.z / step)
        if (i !== state.i || j !== state.j) {
          state.i = i
          state.j = j
          for (let z = 0; z < 4; z++)
            for (let x = 0; x < 4; x++) state.grid[4 * z + x] = vertex(i + x - 1, j + z - 1)
        }
        const x = (i + 0.5) * step,
          z = (j + 0.5) * step
        shadows.setMatrixAt(shadows.count, spot.makeTranslation(x, e.floor, z))
        geometry.attributes.heights.array.set(state.grid, 16 * shadows.count)
        geometry.attributes.gait.setXYZW(shadows.count++, c, s, x - e.x, z - e.z)
      }
    for (const mesh of batches) {
      mesh.visible = !!mesh.count
      if (!mesh.visible) continue
      mesh.computeBoundingSphere()
      mesh.boundingSphere.radius += 1.4
      mesh.instanceMatrix.needsUpdate = true
      mesh.geometry.attributes.gait.needsUpdate = true
      if (mesh !== shadows) {
        mesh.geometry.attributes.state.needsUpdate = true
        mesh.geometry.attributes.motion.needsUpdate = true
        mesh.geometry.attributes.feet.needsUpdate = true
      } else geometry.attributes.heights.needsUpdate = true
    }
  }
}
