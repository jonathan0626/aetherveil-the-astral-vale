import * as T from 'three'

// Light volumes are cross-sections of the window bays in room coordinates.
// One additive draw covers both aisles. Fade edge-on slices and lights near
// the eye so walking through a sunbeam never puts a sheet across the camera.
export function chapelLight(group, low, motion) {
  const positions = [],
    uv = [],
    shafts = [],
    indices = []
  function panel(a, b, c, d, which, aisle, flute) {
    const index = positions.length / 3
    positions.push(...a, ...b, ...c, ...d)
    uv.push(-1, 0, 1, 0, 1, 1, -1, 1)
    for (let j = 0; j < 4; j++) shafts.push(which, aisle, flute)
    indices.push(index, index + 1, index + 2, index, index + 2, index + 3)
  }
  for (const side of [-1, 1])
    for (const bay of [-8, 8]) {
      // The central lancet is taller than the pair flanking it.
      for (let i = -1; i <= 1; i++) {
        if (low && i === 1) continue
        const z = bay + i * 1.87,
          y = 6.24 - 0.83 * Math.abs(i),
          end = side * (9.92 - y * 1.6)
        const beam = (w, t) => [
          side * 9.92 * (1 - t) + end * t,
          y * (1 - t) + w * (1.43 - 0.18 * t),
          z + 2.42 * t,
        ]
        panel(beam(-1, 0), beam(1, 0), beam(1, 1), beam(-1, 1), 0, side, i)
        const pane = (w, t) => [end + side * w * 2.93, 0.078, z + 2.42 + t * 0.96 - w * 0.57]
        panel(pane(-1, -1), pane(1, -1), pane(1, 1), pane(-1, 1), 1, side, i)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('bay', new T.Float32BufferAttribute(shafts, 3))
  geo.setIndex(indices)
  const uniforms = { sunward: { value: 0 }, nightfall: { value: 0 }, seconds: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
     attribute vec3 bay;
     varying vec3 pane;
     varying vec2 local;
     varying vec3 ray;
     void main(){
       local=uv;
       pane=bay;
       ray=position-cameraPosition;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }
   `,
    fragmentShader: `
     varying vec3 pane;
     varying vec2 local;
     varying vec3 ray;
     uniform float sunward, nightfall, seconds;
     void main(){
       float x=local.x;
       float t=local.y;
       float side=pane.y;
       float warm=.5+.5*sunward*side;
       float day=1.-nightfall;
       vec3 tint=mix(vec3(.19,.43,1.),vec3(1.,.69,.31),day*.94);
       float hot=.07+warm*.93;
       float idle=.93+.07*sin(seconds*.59+pane.z);
       float lit=hot*idle*(1.-abs(pane.z)*.24);
       float gain;
       if(pane.x<.5){
          float threads= .52+.23*cos(18.*x+pane.z)+.11*cos(37.*x+pane.z)+.045*sin(x*87.);
          float softness=1.-smoothstep(.18,1.,abs(x));
          float edge=smoothstep(.035,.39,abs(dot(normalize(ray),normalize(vec3(.16*side,0.,1.)))));
          gain=.28*edge*softness*threads*smoothstep(.0,.14,t)*(1.-smoothstep(.13,1.,t));
       }else{
          vec2 p=vec2(x,t*2.-1.);
          float rim=1.-smoothstep(.43,.96,length(p));
          float truss=smoothstep(.04,.29,abs(sin(p.y*5.3+p.x*3.8)*sin(p.y*5.3-p.x*3.8)));
          gain=rim*(.045+.24*truss);
          tint=mix(tint,vec3(.17,.67,1.),.48+.38*cos(p.x*9.));
       }
       gl_FragColor=vec4(tint,gain*lit*smoothstep(.68,2.9,length(ray)));
     }
   `,
  })
  const rays = new T.Mesh(geo, material)
  rays.name = 'Sun through lancets'
  rays.renderOrder = 2
  group.add(rays)
  const trim = group.getObjectByName('Court · trim')?.material
  const floor = group.getObjectByName('Court · floor')?.material
  const stone = group.getObjectByName('Court · stone')?.material
  const glass = group.getObjectByName('Court · glass')?.material
  const rose = group.getObjectByName('Court · rose')?.material
  const dust = group.getObjectByName('Vault dust')
  if (dust) {
    dust.material.size = 0.035
    dust.material.opacity = 0.49
  }
  return (time, dusk, hour) => {
    uniforms.sunward.value = Math.sin(((hour - 12) * Math.PI) / 12)
    uniforms.nightfall.value = dusk
    uniforms.seconds.value = motion ? time : 0
    // The architectural batches have baked illumination. Do not tint the
    // emissive brass, lamps or the local lights on the residents with them.
    trim?.color.setRGB(1.01 - 0.39 * dusk, 0.97 - 0.28 * dusk, 0.98 - 0.07 * dusk)
    floor?.color.setRGB(1.01 - 0.34 * dusk, 0.99 - 0.23 * dusk, 0.96 - 0.065 * dusk)
    stone?.color.setRGB(0.98 - 0.43 * dusk, 0.98 - 0.32 * dusk, 1 - 0.12 * dusk)
    rose?.color.setRGB(0.98 - 0.38 * dusk, 0.99 - 0.17 * dusk, 1.03 + 0.1 * dusk)
    glass?.color.setRGB(1.04 - 0.63 * dusk, 1 - 0.41 * dusk, 0.96 + 0.07 * dusk)
  }
}
