import * as T from 'three'
import { nearbyDen, stepFor, phaseOf } from './encounters.js'
import { makers, release } from './familiar.js'
import { ease, mix } from './valley.js'

const { sin, cos, PI } = Math
const markers = new Set(['fly', 'mote', 'nova', 'bloom'])

// Offset from the den in metres. Each path complements the existing
// wing, tail and ear cycles on the creature's skeleton.
function wander(offset, id, t) {
  switch (id) {
    case 'lumen': // Loop between the two banners.
      return offset.set(0.28 * sin(1.4 * t), 0.13 * sin(2.8 * t), 0.18 * cos(1.4 * t))
    case 'fox': // Dart to either side and dip towards the petal.
      return offset.set(0.51 * sin(1.58 * t), -0.14 - 0.11 * cos(3.16 * t), 0.24 * sin(3.16 * t))
    case 'owl': // Hold a high, watchful hover.
      return offset.set(0.1 * sin(0.84 * t), 0.19 + 0.065 * sin(2.1 * t), 0.1 * cos(1.68 * t))
    case 'ray': // Wide, slow banks.
      return offset.set(0.72 * sin(0.89 * t), 0.15 * sin(1.78 * t), 0.37 * cos(0.89 * t))
    case 'hare': {
      const hop = Math.max(0, sin(3.4 * t)) ** 2
      return offset.set(0.32 * sin(1.7 * t), -0.24 + 0.34 * hop, 0.18 * hop)
    }
    case 'ember': // Spiral on a rising thermal.
      return offset.set(0.32 * cos(1.89 * t), 0.16 + 0.23 * sin(1.89 * t), 0.32 * sin(1.89 * t))
    case 'silkmoth': // Weave a figure eight, dipping at the crossing.
      return offset.set(0.6 * sin(1.55 * t), 0.14 - 0.18 * cos(3.1 * t), 0.26 * sin(3.1 * t))
    case 'hart': // Bow and step forward.
      return offset.set(0.19 * sin(1.13 * t), -0.12 - 0.11 * cos(2.26 * t), 0.34 * cos(2.26 * t))
  }
}

// A single material and quad serve as an invitation, a floating seed or
// a flight gate. Glints are evaluated in the same fragment pass.
function sigil(geometry, clock) {
  const uniforms = { clock, tint: { value: new T.Color() }, shape: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 point;
   void main(){point=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 point;
  uniform vec3 tint;
  uniform float clock,shape;
  float line(float x,float w){return 1.-smoothstep(w,w+max(fwidth(x),.004),abs(x));}
  void main(){
   vec2 p=point;
   float r=length(p),a=atan(p.y,p.x),t=clock;
   float rays=cos(4.*a-t*.7);
   float ink,glow;
   if(shape>1.5){
    float arc=sin(12.*a-t*2.);
    ink=line(r-.78,.009)+line(r-.71,.003)*smoothstep(-.75,.3,arc)
      +line(abs(r-.785)-.08*pow(.5+.5*arc,6.),.004);
    glow=exp(-14.*abs(r-.78))*.72;
   }else{
    vec2 q=abs(p)*vec2(1.28,1.);
    float diamond=q.x+q.y;
    float star=sqrt(q.x)+sqrt(q.y);
    ink=line(diamond-.55,.014)+line(star-.64,.03)+1.-smoothstep(.49,.55,star);
    if(shape>.5)ink+=line(r-.70,.009)*smoothstep(.1,.6,rays);
    glow=exp(-4.8*r)*1.6+.24*line(diamond-.55,.16);
   }
   vec3 color=mix(tint,vec3(1.,.96,.77),min(1.,ink*.83));
   gl_FragColor=vec4(color,min(1.,ink+glow)*(1.-smoothstep(.9,1.,r)));
  }`,
  })
  const mesh = new T.Mesh(geometry, mat)
  mesh.visible = false
  return mesh
}
export function wildSpirits(engine, settings) {
  const clock = { value: 0 },
    plane = new T.PlaneGeometry()
  const badge = sigil(plane, clock),
    objective = sigil(plane, clock)
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const goal = new T.Vector3(),
    right = new T.Vector3(),
    view = new T.Vector3(),
    sight = new T.Line3()
  engine.scene.add(badge, objective)
  let active,
    rig,
    flight = 0,
    scatter = 0,
    hooked = false,
    escapeX = 0,
    escapeZ = 0,
    heading = 0,
    flank = 1,
    greeting,
    started = 0,
    elapsed = 0
  function rest() {
    flight = 0
    hooked = false
    // Detach the skeleton so the scene skips its matrix walk as well.
    // Keep it cached for a return visit across the visibility boundary.
    if (rig?.root.parent) {
      rig.root.visible = false
      rig.root.removeFromParent()
    }
    badge.visible = false
  }
  function hide() {
    rest()
    objective.visible = false
  }
  function startle(p) {
    if (!rig?.root.visible) return
    // The animal springs away from the attacker, veers, then glides back.
    // Keep the motion anchored to its den so its trial remains reachable.
    const dx = rig.root.position.x - p.x
    const dz = rig.root.position.z - p.z
    const inv = 1 / Math.max(0.1, Math.hypot(dx, dz))
    escapeX = dx * inv
    escapeZ = dz * inv
    scatter = scatter > 0 ? -1 : 1
    flight = 2.35
  }
  function mark(p, den, time) {
    const step = stepFor(settings, den)
    objective.visible = !!step && markers.has(step.type)
    if (objective.visible) {
      const ring = step.type === 'fly'
      objective.material.uniforms.tint.value.set(den.hue)
      objective.material.uniforms.shape.value = ring ? 2 : 1
      objective.scale.setScalar(ring ? 9 : step.type === 'mote' ? 1.84 : 2.6)
      objective.position.set(
        step.x,
        step.y + (ring ? 1 : step.type === 'mote' ? 1.25 + 0.18 * sin(time * 2) : 0.34),
        step.z,
      )
      if (ring) objective.rotation.set(0, Math.atan2(p.x - step.x, p.z - step.z), 0)
      else objective.quaternion.copy(engine.camera.quaternion)
    }
  }
  // Lock the approach direction so the visitor stays put when the player
  // looks around. If the player keeps walking, move out of the way in an arc.
  function makeRoom(p, den, distance) {
    if (distance >= 3.6) {
      right.set(0, 0, 0)
      return
    }
    const offset = p.third ? 1.55 : engine.camera.aspect < 0.85 ? 0.32 : 0.85
    const reach = p.third ? 0.95 : 1.8
    if (!right.lengthSq()) {
      const yaw = p.yaw ?? 0
      right.set(cos(yaw), 0, sin(yaw))
      const x = den.x + right.x * offset + right.z * reach
      const z = den.z + right.z * offset - right.x * reach
      flank = engine.world?.blocked(x, den.y + 0.9, z) ? -1 : 1
    }
    const past = (p.x - den.x) * right.z - (p.z - den.z) * right.x
    const turn = ease(-0.3, 1.4, past)
    const weight = 1 - ease(0.3, 3.6, distance)
    const side = flank * mix(offset, 1.92, turn)
    const ahead = reach * (1 - turn)
    goal.x = mix(goal.x, right.x * side + right.z * ahead, weight)
    goal.z = mix(goal.z, right.z * side - right.x * ahead, weight)
  }
  function clearance(p, point) {
    sight.start.set(p.x, p.y + 1.68, p.z)
    sight.end.copy(engine.camera.position)
    const eye = Math.min(point.distanceTo(sight.start), point.distanceTo(sight.end))
    const space = ease(0.28, 2.46, eye)
    if (!p.third || !engine.chasing || sight.distanceSq() < 1) return space
    // Let the rider stay visible when the chase camera passes behind a den.
    sight.closestPointToPoint(point, true, view)
    return space * ease(0.25, 1.2, point.distanceTo(view))
  }
  function update(p, dt, time) {
    const den = nearbyDen(settings, p, 46)
    if (!den) return hide()
    const { x, y, z, hue, id } = den
    const distance = Math.hypot(p.x - x, p.y - y, p.z - z)
    clock.value = time
    // An active flight gate can be well outside the den's draw distance.
    mark(p, den, time)
    if (distance >= 32) return rest()
    if (den !== active) {
      rest()
      if (rig) release(rig)
      active = den
      rig = makers[id](true, false)
    }
    const { root } = rig
    const reset = !root.parent || dt === 0
    if (!root.parent) engine.scene.add(root)
    badge.visible = true
    if (reset) {
      flight = 0
      greeting = undefined
      elapsed = 0
      right.set(0, 0, 0)
    }

    // One greeting per approach, with room to step back without retriggering it.
    const ready = phaseOf(settings, den) === 'ready'
    if (distance > 9) greeting = undefined
    const reaction = ready ? 'celebrate' : 'greet'
    if (distance < 6.5 && greeting !== reaction) {
      greeting = reaction
      started = time
    }
    const strength = motion?.matches ? 0.2 : 1
    const beat = greeting ? Math.min(ready ? 2 : 1, (time - started) / (ready ? 0.74 : 0.96)) : 0
    const pulse = sin(beat * PI) ** 2
    const lift = pulse * strength
    const idle = ease(4.8, 9, distance)
    wander(goal, id, time).multiplyScalar(strength * (0.65 + 0.35 * idle))
    const bank = goal.x * 0.68
    makeRoom(p, den, distance)
    flight = Math.max(0, flight - dt)
    const escape = (1 - ease(1.78, 2.35, flight)) * ease(0, 1.48, flight)
    if (escape) {
      const step = escape * (1 - 0.68 * (1 - strength))
      const weave = scatter * sin(flight * 3.6)
      goal.x += (escapeX * 2.2 - escapeZ * weave * 1.4) * step
      goal.z += (escapeZ * 2.2 + escapeX * weave * 1.4) * step
      goal.y += step * (0.84 + 0.25 * cos(flight * 6))
    } else if (hooked) {
      const pull = strength * sin(time * 10)
      goal.x += pull * 0.35
      goal.y += strength * sin(time * 8) * 0.19
    }
    goal.x += x
    goal.y += y + 1.56 + lift * (ready ? 0.34 : 0.2)
    goal.z += z
    if (!reset) goal.lerpVectors(root.position, goal, 1 - Math.exp(-dt * 10))
    if (engine.world?.blocked(goal.x, goal.y - 0.52, goal.z)) {
      goal.x = reset ? x : root.position.x
      goal.z = reset ? z : root.position.z
    }
    root.position.copy(goal)
    const look =
      escape > 0.66
        ? Math.atan2(escapeX, escapeZ)
        : Math.atan2(p.x - root.position.x, p.z - root.position.z)
    heading +=
      Math.atan2(sin(look - heading), cos(look - heading)) * (reset ? 1 : 1 - Math.exp(-6 * dt))
    root.rotation.set(0.14 * lift, heading + idle * bank, 0, 'YXZ')
    const space = distance < 11 ? clearance(p, root.position) : 1
    const size = (id === 'lumen' ? 1.45 : 1.67) * (1 - ease(25, 32, distance)) * space
    root.visible = size > 0.01
    root.scale.setScalar(Math.max(0.01, size))

    // Keep the path and marker smooth. Only the skeletal pose is sampled
    // less often at a distance or behind the camera.
    view.set(0, 0, -1).applyQuaternion(engine.camera.quaternion)
    const behind = root.position.dot(view) - engine.camera.position.dot(view) < -2
    const interval = behind ? 0.15 : distance > 16 ? (engine.low ? 1 / 20 : 1 / 30) : 0
    elapsed += dt
    if (reset || elapsed >= interval) {
      rig.update(time, elapsed, {
        speed: 0.24 + idle * 2.8 + escape * 5 + (hooked ? 2 : 0),
        bank,
        burst: (ready ? 0.28 : 0) + lift * (ready ? 0.68 : 0.45),
        tint: hue,
      })
      elapsed = 0
    }
    badge.position.copy(root.position)
    badge.position.y += 0.63 + 0.64 * space + 0.075 * sin(time * 3) * strength
    const badgeSpace =
      distance < 11 ? ease(0.3, 1.3, badge.position.distanceTo(engine.camera.position)) : 1
    badge.scale.setScalar(
      (0.8 + 0.6 * idle + 0.15 * lift) * (1 - ease(28, 32, distance)) * badgeSpace,
    )
    badge.material.uniforms.tint.value.set(ready ? 0xffd278 : hue)
    badge.material.uniforms.shape.value = ready ? 1 : 0
    badge.quaternion.copy(engine.camera.quaternion)
    if (hooked) {
      badge.visible = false
      objective.visible = false
    }
  }
  return {
    update,
    hide,
    startle,
    tether(value) {
      hooked = value
      if (value) flight = 0
    },
    get den() {
      return rig?.root.visible ? active : null
    },
    get position() {
      return rig?.root.position
    },
  }
}
