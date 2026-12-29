import * as T from 'three'
import { animalShapes, crestNecks } from './animal-shapes.js'
import { forageShapes } from './forage-shapes.js'
import { habitats } from './habitat-data.js'
import { fieldMeshKit } from './field-mesh.js'
import { habitatBudget } from './frame-budget.js'

const { sin, cos, PI, min, max } = Math
function fieldMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.065 })
  m.name = 'Frontier naturalists'
  m.customProgramCacheKey = () => 'terrace-fauna-v2'
  // Rotate the pre-batched normals along with the joints. Only the little
  // local pose changes per frame, never the source vertex or index buffers.
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      attribute vec4 hinge;
      attribute float gleam;
      attribute vec4 limb;
      attribute vec4 display;
      varying vec2 vSignal;
      mat2 jointTurn(float a) {
        float s=sin(a), c=cos(a);
        return mat2(c,s,-s,c);
      }
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      vec3 part=position-hinge.xyz;
      float id=abs(hinge.w), side=sign(hinge.w);
      if (id==1. || id==5.) {
        mat2 r=jointTurn(side*(id==1. ? limb.y : display.x));
        part.xy=r*part.xy;
        objectNormal.xy=r*objectNormal.xy;
        if (id==5.) {
          // Move the root with the parent's nod. Leave the fan or ear
          // upright in its own frame, even when grazing.
          vec2 anchor=hinge.yz-display.yz;
          part.yz+=jointTurn(limb.z)*anchor-anchor;
        } else if (display.x>0.) {
          // Fold the primaries back along the flank at the roost.
          mat2 tuck=jointTurn(-side*1.34*display.x);
          float ratio=1.-0.52*display.x;
          part.x*=ratio;
          objectNormal.x/=ratio;
          part.xz=tuck*part.xz;
          objectNormal.xz=tuck*objectNormal.xz;
        }
      } else if (id==2. || id==3. || id==6.) {
        mat2 r=jointTurn(id==2. ? side*limb.x : (id==3. ? limb.z : display.y));
        part.yz=r*part.yz;
        objectNormal.yz=r*objectNormal.yz;
      } else if (id==4.) {
        mat2 r=jointTurn(limb.w);
        part.xz=r*part.xz;
        objectNormal.xz=r*objectNormal.xz;
      } else if (id==7.) {
        part*=display.z;
        part.y-=display.y*0.16;
      } else if (id==8.) {
        part*=display.z;
      } else if (id==9.) {
        part*=display.y;
        part.y+=display.x;
      }
      vSignal=vec2(gleam,display.w);
    `).replace('#include <begin_vertex>', 'vec3 transformed=part+hinge.xyz;')
    shader.fragmentShader = 'varying vec2 vSignal;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rimGlow=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
       outgoingLight+=diffuseColor.rgb*vSignal.x+vec3(1.,0.37,0.065)*rimGlow*vSignal.y;
       #include <opaque_fragment>`,
    )
  }
  return m
}

function meshFor(g, material, n, name) {
  const mesh = new T.InstancedMesh(g, material, n)
  mesh.name = name
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 10)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  mesh.visible = false
  return mesh
}

function writePose(mesh, pose, a, t, dt, motion) {
  const { activity, index, speed } = a
  const { limb, display } = mesh.geometry.attributes
  const resting = activity === 'rest' ||
    (a.kind.perch && (activity === 'settle' || activity === 'listen') && a.lift < 0.68)
  const wind = activity === 'tell' || activity === 'display'
  const eating = activity === 'graze' || activity === 'dig' || activity === 'sip'
  const phase = motion ? t * 2.36 + index * 2.23 : 0
  const moving = motion && speed ? min(1, speed) : 0
  const swing = sin(a.stride) * moving
  const rise = motion ? sin(phase) * 0.012 : 0
  // Smooth abrupt changes of intent, especially the old-wings-to-dive
  // transition. The visible hold always precedes the lunge.
  const rig = a.pose ??= { threat: 0, lower: 0, curl: 0, sleep: 0, last: -1 }
  const ease = !motion || t - rig.last > 0.5 ? 1 : min(1, dt * 9)
  rig.last = t
  rig.threat += (Number(wind) - rig.threat) * ease
  rig.lower += (Number(eating) - rig.lower) * ease
  rig.curl += (Number(activity === 'curl') - rig.curl) * ease
  rig.sleep += ((resting ? 1 : 0) - rig.sleep) * ease
  const { threat, lower, curl, sleep } = rig
  const pulse = motion ? 0.76 + 0.24 * sin(phase * 4.15) : 1
  const gait = a.kind.gait
  let lift = rise, pitch = 0, roll = 0, yaw = 0, leg = swing * 0.36
  let wing = 0, head = 0, tail = swing * 0.2 + 0.087 * sin(phase)
  let crest = 0, claw = 0, width = 1, height = 1, length = 1
  if (gait === 'bound') {
    lift += max(0, -cos(a.stride)) * 0.23 * moving
    pitch = swing * 0.12
    head = lower * (0.88 + 0.1 * sin(phase * 3.7)) + sleep * 0.45
    crest = -0.91 * sleep - 0.28 * moving + 0.08 * sin(phase * 1.22)
    height = 1 - 0.3 * sleep
  } else if (gait === 'glide') {
    const dive = activity === 'stoop'
    crest = sleep
    wing = dive ? 0.63 : sleep * 0.08 + (1 - sleep) *
      (0.1 + 0.32 * threat + sin(phase * 2.55) * (threat ? 0.43 : 0.16))
    roll = a.bank
    lift = rise * (4 - 3.5 * sleep)
    pitch = dive ? 0.37 : threat * -0.16 - 0.04 * sin(phase)
    head = 0.17 + threat * 0.33 + sleep * 0.48
  } else if (gait === 'hover') {
    crest = sleep
    wing = sleep * 0.12 + (1 - sleep) * (0.24 + 0.88 * sin(phase * 14))
    pitch = lower * 0.53 + moving * 0.23 + sleep * 0.32
    lift = rise * (4 - 3.5 * sleep) * (1 - lower)
    head = 0.125 * lower + sleep * 0.34
    // The load of pollen follows the forward tip of the tilted beak.
    claw = head
  } else if (gait === 'stalk') {
    const ambush = activity === 'ambush'
    claw = -1.15 * threat + (activity === 'snare' ? 0.32 : 0.06 * sin(phase))
    roll = 0.048 * sin(phase)
    pitch = threat * -0.14
    height = 1 - 0.41 * sleep - (ambush ? 0.22 : 0)
    head = 0.11 * sin(phase * 0.7)
  } else if (gait === 'amble') {
    width = 1 + 0.17 * curl
    length = 1 - 0.43 * curl
    head = lower * (0.446 + 0.112 * sin(phase * 4)) + 1.29 * curl + 0.26 * sleep
    tail *= 1 - curl
    pitch = 0.1 * lower + 0.046 * swing
    roll = swing * 0.072
    lift += 0.028 - 0.046 * curl
    height = 1 + 0.16 * curl - 0.23 * sleep
  } else {
    crest = -0.16 + 0.52 * threat + 0.078 * sin(phase * 1.53)
    tail = 0.51 * swing + 0.16 * sin(phase * 1.1)
    yaw = -0.166 * swing
    height = 1 + 0.17 * threat - 0.23 * sleep
    head = -0.38 * threat + 0.079 * sin(phase)
    leg *= 0.73
  }
  pose.position.set(a.x, a.y + lift, a.z)
  pose.rotation.set(pitch, a.yaw + yaw, roll, 'YXZ')
  pose.scale.set(width, height, length)
  limb.setXYZW(mesh.count, leg, wing, head, tail)
  // Crested animals never carry pollen or use the mantis claw joint.
  const neck = crestNecks[a.id]
  display.setXYZW(mesh.count, crest, neck?.[0] ?? claw, neck?.[1] ?? (a.pollen ? 1 : 0), threat * pulse * 1.54)
}

export function habitatArt(scene, texture, low) {
  const build = fieldMeshKit(low)
  const material = fieldMaterial()
  const pose = new T.Object3D()
  const beds = Object.create(null)
  const models = Object.create(null)
  function batch(name, author, cap) {
    const g = build(author)
    for (const key of ['limb', 'display'])
      g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4)
        .setUsage(T.DynamicDrawUsage))
    const mesh = meshFor(g, material, cap, 'Terrace · ' + name)
    scene.add(mesh)
    return mesh
  }
  for (const site of habitats) {
    for (const group of site.groups)
      models[group.id] = batch(group.id, animalShapes[group.id], group.cap)
    const id = site.beds[0][2]
    beds[id] = batch(id, forageShapes[id], habitatBudget.beds)
  }
  const shade = meshFor(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map: texture, color: 0x0b061c, opacity: 0.83, transparent: true, depthWrite: false,
  }), habitatBudget.slots, 'Terrace · contact')
  scene.add(shade)
  // Only two species, two beds and one combined contact shadow can ever
  // be on screen. Keep Three's frustum checks with district-local bounds.
  let local, previous = 0
  const batches = []
  function attach(o, b) {
    o.boundingSphere.center.set(b.home.x, b.home.y + 1.8, b.home.z - 6.7)
    batches.push(o)
  }
  function switchSite(b) {
    for (const o of batches) {
      o.visible = false
      o.count = 0
    }
    batches.length = 0
    local = b
    if (!b) return
    for (const key in b.families) attach(models[key], b)
    attach(beds[b.beds[0].food], b)
    attach(shade, b)
  }
  function place(o, s = 1) {
    pose.scale.multiplyScalar(s)
    pose.updateMatrix()
    o.setMatrixAt(o.count++, pose.matrix)
  }
  return (time, eye, b, motion = true, pressure = 0) => {
    const dt = max(0, time - previous)
    previous = time
    const range = b ? (eye.x - b.home.x) ** 2 + (eye.y - b.home.y) ** 2 +
      (eye.z - b.home.z + 6.7) ** 2 : Infinity
    const limit = low ? 77 : 100
    if (range > limit ** 2) b = null
    if (b !== local) switchSite(b)
    if (!local) return
    const t = motion ? time : 0
    const far = range > ((low ? 15 : 24) - pressure * 2) ** 2
    const fading = min(1, (limit ** 2 - range) / (limit ** 2 * 0.27))
    const shadows = range < (habitatBudget.shadows - pressure * 5) ** 2
    for (const o of batches) o.count = 0
    for (const a of b.animals) {
      if (!a.live || a.emerging === 1) continue
      const mesh = models[a.id]
      writePose(mesh, pose, a, t, dt, motion)
      const scale = fading * (1 - a.emerging ** 2)
      place(mesh, scale)
      if (!shadows || a.lift > 2.9) continue
      const radius = (a.kind.size * 4 - 0.16 * a.lift) * scale
      pose.position.y = b.home.y + 0.024
      pose.rotation.set(-PI / 2, a.yaw, 0, 'YXZ')
      pose.scale.set(radius, radius * 1.31, 1)
      place(shade)
    }
    const bedMesh = beds[b.beds[0].food]
    for (const bed of b.beds) {
      const marked = b.stage === 1 && bed.index === (b.id === 'kiln' ? 1 : 0)
      const active = b.id === 'kiln'
        ? bed.index === 0 || b.secondVent > b.now || b.stage === 2
        : bed.ready <= b.now
      const goal = active ? 1 : 0.11
      bed.growth = (bed.growth ?? goal) + (goal - (bed.growth ?? goal)) * min(1, dt * 4.7)
      const gust = b.id === 'kiln' && motion ? 1 + sin(t * 7.42 + bed.index) * 0.08 : 1
      pose.position.set(bed.x, b.home.y, bed.z)
      pose.rotation.set(0, 0, 0)
      pose.scale.setScalar(1)
      bedMesh.geometry.attributes.display.setXYZW(bedMesh.count,
        0.073 * sin(t * 2.6), marked ? 1 : 0, bed.growth * gust, marked ? 0.46 : 0)
      place(bedMesh, fading)
    }
    for (const o of batches) {
      o.visible = o.count > 0
      if (!o.visible) continue
      o.instanceMatrix.needsUpdate = true
      if (o === shade) continue
      const g = o.geometry
      g.setDrawRange(0, far ? g.userData.outline : g.index.count)
      g.attributes.display.needsUpdate = true
      if (o !== bedMesh) g.attributes.limb.needsUpdate = true
    }
  }
}
