import * as T from 'three'
import { nearbyDen, stepFor, phaseOf } from './encounters.js'
import { makers, release } from './familiar.js'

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
  engine.scene.add(badge, objective)
  let active,
    rig,
    heading = 0
  function hide() {
    if (rig) rig.root.visible = false
    badge.visible = objective.visible = false
  }
  function update(p, dt, time) {
    const den = nearbyDen(settings, p, 46)
    if (!den) {
      hide()
      return
    }
    const { x, y, z, hue } = den
    const dx = p.x - x,
      dz = p.z - z
    const look = Math.atan2(dx, dz)
    if (den !== active) {
      if (rig) {
        rig.root.removeFromParent()
        release(rig)
      }
      active = den
      rig = makers[den.id](true, false)
      engine.scene.add(rig.root)
      heading = look
      objective.material.uniforms.tint.value.set(hue)
    }
    const far = dx * dx + dz * dz + (p.y - y) ** 2 > 32 ** 2
    const root = rig.root
    root.visible = badge.visible = !far
    clock.value = time
    const step = stepFor(settings, den)
    objective.visible = !!step && ['fly', 'mote', 'nova', 'bloom'].includes(step.type)
    if (objective.visible) {
      const ring = step.type === 'fly'
      objective.material.uniforms.shape.value = ring ? 2 : 1
      objective.scale.setScalar(ring ? 9 : step.type === 'mote' ? 1.84 : 2.6)
      objective.position.set(
        step.x,
        step.y + (ring ? 1 : step.type === 'mote' ? 1.25 + 0.18 * Math.sin(time * 2) : 0.34),
        step.z,
      )
      if (ring) objective.rotation.set(0, Math.atan2(p.x - step.x, p.z - step.z), 0)
      else objective.quaternion.copy(engine.camera.quaternion)
    }
    if (far) return
    const close = dx * dx + dz * dz < 36,
      ready = phaseOf(settings, den) === 'ready'
    const drift = (den.id === 'lumen' ? 0.19 : 0.47) * Math.sin(time * 1.18)
    heading +=
      Math.atan2(Math.sin(look - heading), Math.cos(look - heading)) * (1 - Math.exp(-6 * dt))
    root.position.set(
      x + drift,
      y + 1.56 + 0.16 * Math.sin(time * 2.47),
      z + 0.32 * Math.cos(time * 1.18),
    )
    root.rotation.set(0, heading + 0.18 * Math.cos(time * 1.18), 0)
    root.scale.setScalar(den.id === 'lumen' ? 1.45 : 1.67)
    rig.update(time, dt, {
      speed: close ? 0.24 : 1.5,
      bank: drift,
      burst: ready ? 0.38 : 0,
      tint: hue,
    })
    badge.position.copy(root.position)
    badge.position.y += 1.27 + 0.075 * Math.sin(time * 3)
    badge.scale.setScalar(close ? 0.8 : 1.4)
    badge.material.uniforms.tint.value.set(ready ? 0xffd278 : hue)
    badge.material.uniforms.shape.value = ready ? 1 : 0
    badge.quaternion.copy(engine.camera.quaternion)
  }
  return { update, hide }
}
