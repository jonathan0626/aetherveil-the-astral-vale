import * as T from 'three'
import { starRayPod } from './moonsail-ray-art.js'

const { PI, sin, cos, min, max, exp } = Math
const { smoothstep, lerp, clamp } = T.MathUtils
const scale = [1, 0.91, 0.555]

// One small ring of fading motes. Drop a sample at the moving whip of
// each ray, retaining its old world position rather than stretching a
// ribbon when a ray banks. The fireflies share this draw at sunset.
function glowTrail(low, clock, hunt) {
  const n = low ? 12 : 22,
    capacity = n * 3 + (low ? 24 : 50)
  const g = new T.BufferGeometry()
  const origin = new T.Float32BufferAttribute(new Float32Array(capacity * 3), 3)
  const seed = new T.Float32BufferAttribute(new Float32Array(capacity * 3), 3)
  for (let i = 0; i < capacity; i++) {
    if (i >= n * 3) origin.setXYZ(i, i % 2 ? 16 : -16, 6, 17)
    seed.setXYZ(i, i >= n * 3 ? -1 : i % 3, i * 2.4, -12)
  }
  g.setAttribute('position', origin.setUsage(T.DynamicDrawUsage))
  g.setAttribute('seed', seed.setUsage(T.DynamicDrawUsage))
  const mat = new T.ShaderMaterial({
    uniforms: { clock, hunt },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 seed;
      uniform float clock, hunt;
      varying vec4 halo;
      void main(){
        vec3 pt=position;
        float phase=seed.y;
        if(seed.x<0.){
          pt+=vec3(4.9*cos(phase+clock*.273),1.58*sin(phase*2.25+clock*.731),5.6*sin(phase*.41+clock*.318));
          halo=vec4(1.8,1.02,.25,hunt*(.67+.32*cos(phase+clock*2.3)));
        }else{
          float life=clamp((clock-seed.z)*.71,0.,1.);
          pt+=life*vec3(.52*sin(phase),.35*cos(phase)-.52,.42*cos(phase*3.8));
          vec3 tint=seed.x<.5?vec3(.29,1.02,1.92):seed.x<1.5?vec3(1.93,.86,.41):vec3(.74,.564,1.97);
          halo=vec4(tint,.81*(1.-life)*(1.-life));
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
        gl_PointSize=clamp((182.+54.*sin(phase))/max(1.,gl_Position.w),1.,32.);
      }`,
    fragmentShader: `
      varying vec4 halo;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=dot(q,q);
        gl_FragColor=vec4(halo.rgb,halo.a*(.42*exp(-r*4.)+.8*exp(-r*62.)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const sparks = new T.Points(g, mat)
  sparks.name = 'Moonsail · Luminous wake'
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 15, 18), 55)
  const tip = new T.Vector3()
  let next = 0,
    last = -1
  function trace(pod) {
    const t = clock.value
    if (t >= last && t - last < 1.4 / n) return
    if (t < last) for (let i = 0; i < n * 3; i++) seed.setZ(i, -12)
    last = t
    const attr = pod.geometry.attributes.mood
    for (let i = 0; i < 3; i++) {
      const phase = attr.getX(i) * 1.12 - 4.86 * 1.28
      tip.set(4.86 * 0.162 * sin(phase), -0.084 + 4.86 * (0.091 * cos(phase - 0.86) + 0.043), -6.34)
      tip.applyMatrix4(podPose.fromArray(pod.instanceMatrix.array, 16 * i))
      origin.setXYZ(next, tip.x, tip.y, tip.z)
      seed.setZ(next, t)
      next = (next + 1) % (n * 3)
    }
    origin.needsUpdate = seed.needsUpdate = true
  }
  const podPose = new T.Matrix4()
  return { sparks, trace }
}

export function starRays(site, low) {
  const root = new T.Group()
  root.name = 'Moonsail · The sky family'
  root.position.copy(site)
  const quiet = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const clock = { value: 0 },
    light = { value: 0 },
    hunt = { value: 0 }
  const pod = starRayPod(low, light)
  const { sparks, trace } = glowTrail(low, clock, hunt)
  root.add(pod, sparks)
  root.visible = false
  const g = pod.geometry
  const poses = scale.map((size) => {
    const pose = new T.Object3D()
    pose.scale.setScalar(size)
    pose.rotation.order = 'YXZ'
    return pose
  })
  const goal = new T.Vector3(),
    drift = new T.Vector3()
  const upper = [0, 0, 0]
  const radius = low ? 244 : 346
  let last,
    near = false,
    welcome = 0

  function update(time, eye, dusk = 0, hour = 9, call = false, keeper) {
    const ex = eye.x - site.x,
      ey = eye.y - site.y,
      ez = eye.z - site.z
    const distance = ex * ex + (ey - 13) ** 2 + (ez - 18) ** 2
    if (distance > (radius + (root.visible ? 16 : 0)) ** 2) {
      root.visible = false
      return
    }
    const step = time - last
    const resume = quiet || !root.visible || !Number.isFinite(step) || step < 0 || step > 2
    if (!resume && !call && !welcome && distance > 124 ** 2 && step < 1 / 15) return
    root.visible = true
    last = time
    const dt = resume ? 0 : step
    const t = (clock.value = quiet ? 0 : time)
    light.value = dusk
    near = distance < ((low ? 65 : 101) + (near ? 12 : 0)) ** 2
    g.setDrawRange(near ? 0 : g.userData.fine, near ? g.userData.fine : g.userData.far)
    // The solar clock controls the activity, while the animation clock
    // carries each wingbeat through sunrise, a time skip or a greeting.
    const dawn = smoothstep(hour, 4.65, 5.95) * (1 - smoothstep(hour, 7.15, 8.45))
    const feeding = smoothstep(hour, 16.5, 17.73) * (1 - smoothstep(hour, 19.15, 20.33))
    const night = 1 - smoothstep(hour, 4.78, 7.5) + smoothstep(hour, 18.35, 20.5)
    welcome = resume ? Number(!!call) : clamp(welcome + (call ? dt / 5 : -dt / 6), 0, 1)
    hunt.value = feeding * (1 - welcome)
    const keeperX = keeper ? clamp(keeper.x - site.x, -9, 9) : 0
    const keeperZ = keeper ? clamp(keeper.z - site.z, 9, 23) : 14
    for (let i = 0; i < 3; i++) {
      const calf = i === 2
      const side = i === 1 ? 1 : -1
      const pose = poses[i]
      const p = pose.position
      const phase = t * 0.166 + (i === 1 ? PI : calf ? -0.865 : 0)
      const beat = t * (calf ? 2.84 : i === 1 ? 1.89 : 1.63) + i * 2.12
      // In daylight the adults coast on a wide thermal. They draw
      // tighter spirals around each other at night, with the calf just
      // behind the western adult on the inside of its turn.
      const orbit = lerp(31.1, 12.1 + 3.8 * cos(t * 0.257), night)
      goal.set(
        orbit * cos(phase) * (calf ? 0.79 : 1),
        22 + 2.4 * sin(phase * 2.01) + night * (-8.8 + 2.54 * cos(phase)) + (calf ? 2.1 : 0),
        19.8 + (11 - night * 1.5) * sin(phase) * (calf ? 0.8 : 1),
      )
      // Skim the two clouds of fireflies. The smaller ray picks up
      // stragglers in the lee of the western adult.
      const dive = t * 0.44 + (calf ? -1.26 : i * 1.8)
      goal.x = lerp(goal.x, side * (calf ? 12 : 16) + 5.74 * cos(dive), feeding)
      goal.z = lerp(goal.z, 17 + 6.59 * sin(dive), feeding)
      goal.y = lerp(goal.y, 8.48 + 1.4 * cos(2 * dive) + (calf ? 1.8 : 0), feeding)
      // At first light the family takes turns dipping towards the keeper.
      const dip = 1 - smoothstep(cos(phase), -0.4, 0.88)
      goal.x = lerp(goal.x, keeperX + 11.75 * sin(phase), dawn)
      goal.z = lerp(goal.z, keeperZ + 5 + 4.3 * cos(phase), dawn)
      goal.y = lerp(goal.y, 15.2 - dip * (keeper ? 7.88 : 4.2) + (calf ? 2.6 : 0), dawn)
      // Fan out over the south avenue. Adults bow in sequence and
      // the juvenile glides into the space between them a moment later.
      const answer = smoothstep(welcome, 0.119 * i, 0.765 + 0.117 * i)
      const salute = 0.5 + 0.5 * cos(t * 1.44 - i * 1.84)
      const actorX = clamp(ex, -4, 4) * 0.26 + keeperX * 0.09
      goal.x = lerp(goal.x, actorX + (calf ? 0 : side * 5.85) + 0.66 * sin(beat * 0.43), answer)
      goal.y = lerp(goal.y, (calf ? 5.28 : 7.4) - salute * 0.86, answer)
      goal.z = lerp(goal.z, (calf ? 11.8 : 14.6) + 1.31 * cos(beat * 0.46), answer)
      // Leave vertical space for a low broom pass. A visitor on foot
      // draws a curious tilt of the head instead of startling the pod.
      const d2 = (goal.x - ex) ** 2 + (goal.z - ez) ** 2
      const interest = 1 - smoothstep(d2, 8, 124)
      const above = ey - goal.y
      // If the rider is already overhead, yield downwards instead of
      // flying up into them. Leave a floor above the garden lanterns.
      const margin =
        above > 1.6 ? max(min(0, 6.7 - goal.y), min(0, above - 5.3)) : max(0, above + 5.3)
      const lift = ey > 3 ? interest * margin : 0
      upper[i] = resume ? lift : lerp(upper[i], lift, 1 - exp(-3 * dt))
      goal.y += upper[i]
      for (let j = 0; j < i; j++) {
        const leader = poses[j].position
        const gap = (goal.x - leader.x) ** 2 + (goal.z - leader.z) ** 2
        const space = 1 - smoothstep(gap, 4, calf ? 43 : 68)
        goal.y += space * max(0, leader.y + 3.42 - goal.y)
      }
      if (resume) p.copy(goal)
      drift.subVectors(goal, p)
      const ease = resume ? 1 : 1 - exp(-dt * 3.28)
      if (!resume) p.addScaledVector(drift, min(ease, (dt * 13) / max(0.001, drift.length())))
      const tilt = clamp(interest * 0.51 + answer * (1 - 0.5 * interest) + dip * dawn * 0.34, 0, 1)
      const facing = Math.atan2(ex - p.x, ez - p.z)
      const direction = resume ? Math.atan2(-sin(phase), cos(phase)) : Math.atan2(drift.x, drift.z)
      const turn = tilt * Math.atan2(sin(facing - direction), cos(facing - direction))
      const yaw = direction + turn - pose.rotation.y
      const arc = Math.atan2(sin(yaw), cos(yaw))
      const angle = resume
        ? direction + turn
        : pose.rotation.y + clamp(ease * arc, -1.49 * dt, 1.49 * dt)
      const bank = (resume ? 0 : clamp(-0.46 * arc, -0.39, 0.39)) + 0.089 * sin(beat * 0.57)
      const pitch = lerp(clamp(-0.28 * drift.y, -0.22, 0.25), 0.115 + 0.21 * salute, tilt)
      pose.rotation.set(
        lerp(pose.rotation.x, pitch, ease),
        angle,
        lerp(pose.rotation.z, bank, ease),
      )
      pose.updateMatrix()
      pod.setMatrixAt(i, pose.matrix)
      g.attributes.mood.setXYZ(i, beat, i, answer * (0.68 + 0.32 * salute) + 0.17 * interest)
    }
    g.attributes.mood.needsUpdate = pod.instanceMatrix.needsUpdate = true
    sparks.visible = near && !quiet
    if (sparks.visible) trace(pod)
  }
  return { root, update }
}
