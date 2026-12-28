import * as T from 'three'

const { PI, sin, cos, exp } = Math
// Each cross-section wraps back on itself. The fine and distant outlines
// reference the same vertices, including the rolled lip of each feeding fin.
function rayFoil(low) {
  const xyz = [],
    skin = [],
    fine = [],
    distant = []
  function ring(rows, steps, point, flip = false, detail = false) {
    const base = xyz.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < steps; j++) {
        const a = (j * 2 * PI) / steps
        const [x, y, z, part, u = 0, v = 0] = point(i / rows, cos(a), sin(a))
        xyz.push(x, y, z)
        skin.push(part, u, v)
      }
    }
    function stitch(indices, stride) {
      for (let i = 0; i < rows; i += stride)
        for (let j = 0; j < steps; j += stride) {
          const a = base + i * steps + j,
            b = base + i * steps + ((j + stride) % steps),
            d = steps * stride
          if (flip) indices.push(a, b, a + d, b, b + d, a + d)
          else indices.push(a, a + d, b, b, a + d, b + d)
        }
    }
    stitch(fine, 1)
    if (!detail) stitch(distant, 2)
  }
  // A rounded, thick leading edge falls away to a thin, swept trailing
  // edge. No seam between the trunk and the pectoral fins.
  ring(low ? 28 : 48, low ? 16 : 28, (t, c, s) => {
    const u = Math.abs(t * 2 - 1),
      v = (1 - c) * 0.5
    const root = exp(-14 * u * u)
    const bow = 1.32 - 1.5 * u * u - 0.68 * u ** 7
    const chord = 0.018 + (2.07 + 1.43 * root) * (1 - u ** 3) ** 0.81
    const thickness = 0.005 + (0.141 + 0.35 * root) * (1 - u ** 2)
    const camber = 0.096 * (1 - v) + 0.16 * u - 0.23 * v + 0.37 * u ** 5
    return [
      (t * 2 - 1) * 3.82,
      camber + s * thickness * (1.32 - 0.72 * v),
      bow - chord * v,
      0,
      t,
      v,
    ]
  })
  // A flexible whip and split luminous pennant. Fin rays stiffen the
  // root, leaving the narrow tip free to lag behind a change of course.
  ring(low ? 18 : 30, low ? 6 : 10, (t, c, s) => {
    const r = 0.109 * (1 - t) ** 1.15 + 0.014 + 0.145 * exp(-122 * t * t)
    return [r * c, -0.084 + s * r * 0.75, -1.28 - 5.06 * t, 6, t, s]
  })
  for (const side of [-1, 1]) {
    ring(low ? 6 : 10, 6, (t, c, s) => {
      const silk = sin(PI * t) ** 0.84
      return [
        side * (t * 0.32 + silk * 0.071) + c * (0.003 + 0.106 * silk),
        -0.084 + s * (0.002 + 0.034 * silk) + 0.26 * t * t,
        -5.43 - 1.29 * t,
        7,
        t,
        c,
      ]
    })
    // The front fins scoop plankton out of the sky. A rolled outer
    // margin curls back over the cheek, showing a pale inner surface.
    ring(
      low ? 8 : 14,
      low ? 8 : 12,
      (t, c, s) => {
        const rim = sin(PI * t) ** 0.63
        const x = 0.49 + 1.02 * t + 0.066 * sin(PI * t) + (0.003 + 0.184 * rim) * c
        const y = -0.06 - 0.254 * sin(PI * t) + 0.214 * t ** 4 + 0.119 * s * rim - 0.132 * c * rim
        return [
          side * x,
          y,
          0.79 + 1.18 * t + 0.113 * sin(PI * t) - (0.137 * c + 0.083 * s) * rim,
          1,
          t,
          s,
        ]
      },
      side > 0,
    )
    // A domed onyx lens, amber limbus and glint, under a plated brow.
    ring(
      low ? 6 : 10,
      low ? 10 : 14,
      (t, c, s) => {
        const r = 0.002 + sin(PI * t)
        return [
          side * (0.874 + 0.217 * r * c),
          0.111 + 0.139 * r * s + 0.037 * r * c,
          1.039 + 0.329 * t - 0.06 * r * c,
          4,
          r * c,
          r * s,
        ]
      },
      side > 0,
    )
    ring(
      low ? 6 : 10,
      6,
      (t, c, s) => {
        const r = 0.002 + 0.047 * sin(PI * t)
        return [
          side * (0.51 + 0.846 * t),
          0.151 + 0.11 * sin(PI * t) + r * c,
          1.283 - 0.197 * t + 0.082 * sin(PI * t) + r * s,
          2,
          t,
          s,
        ]
      },
      side > 0,
      true,
    )
  }
  // The feeding aperture sits under the leading edge between both lobes.
  ring(
    12,
    8,
    (t, c, s) => {
      const x = 2 * t - 1,
        r = 0.002 + 1 - x * x
      return [
        0.564 * x,
        -0.086 + 0.031 * x * x + 0.023 * c * r,
        1.273 - 0.027 * x * x + 0.013 * s * r,
        3,
      ]
    },
    true,
  )
  // Narrow dorsal sail just above the tailstock.
  ring(8, 6, (t, c, s) => {
    const r = 0.003 + 0.064 * sin(PI * t)
    return [r * c, 0.061 + 0.46 * t, -1.037 - 0.89 * t + 0.45 * s * (1 - t), 1, t, s]
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('seal', new T.Float32BufferAttribute(skin, 3))
  g.setIndex(fine)
  g.computeVertexNormals()
  g.setIndex(fine.concat(distant))
  g.userData.fine = fine.length
  g.userData.far = distant.length
  g.setDrawRange(0, fine.length)
  return g
}

const varyings = `
  varying vec3 vSeal;
  varying vec3 vRay;
  varying vec3 vPose;
`
const bend = `
  #include <beginnormal_vertex>
  vRay = position;
  vSeal = seal;
  vPose = mood;
  vec3 flexed = position;
  float beat = mood.x;
  if(seal.x<.5){
    // Delay the trailing edge relative to the front spar of the foil.
    float span=abs(position.x)/3.82;
    float lever=smoothstep(.08,1.24,span);
    float wave=beat-1.88*span-1.18*seal.z*(1.-span*span);
    float sail=lever*(.58+.11*mood.z)*sin(wave);
    float c=cos(sail),s=sin(sail)*sign(position.x);
    flexed.xy=mat2(c,s,-s,c)*position.xy;
    flexed.y+=.108*lever*sin(wave+.58);
    float bend=sail*1.86-.8*span*lever*cos(wave);
    float nc=cos(bend),ns=sin(bend)*sign(position.x);
    objectNormal.xy=mat2(nc,ns,-ns,nc)*objectNormal.xy;
  }else if(seal.x>5.5){
    float t=max(0.,-position.z-1.48);
    float wave=beat*1.12-t*1.28;
    flexed.x+=t*.162*sin(wave);
    flexed.y+=t*(.091*cos(wave-.86)+.043);
    objectNormal.z+=.162*objectNormal.x*(sin(wave)-t*1.28*cos(wave));
  }else if(seal.x==1. && position.z>.8){
    flexed.y+=.109*seal.y*seal.y*sin(beat-.42*seal.y);
  }else if(seal.x==4.){
    float blink=1.-smoothstep(.001,.025,abs(fract(.037*beat+mood.y*.21)-.81));
    flexed.y=mix(flexed.y,.111,.922*blink);
  }
`
const luminous = `
  float part=vSeal.x;
  float mark=vPose.y;
  float answer=vPose.z;
  vec3 light=mark<.5?vec3(.095,1.19,1.85):mark<1.5?vec3(1.76,.633,.11):vec3(.674,.43,1.98);
  vec3 pearl=vec3(1.78,1.82,1.62);
  vec3 ink=mark<.5?vec3(.011,.028,.087):mark<1.5?vec3(.084,.013,.092):vec3(.041,.028,.182);
  vec3 tide=mark<.5?vec3(.029,.318,.551):mark<1.5?vec3(.703,.135,.16):vec3(.164,.25,.694);
  float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
  vec3 albedo=ink;
  vec3 shine=vec3(0.);
  if(part<.5){
    float u=abs(2.*vSeal.y-1.);
    float v=vSeal.z;
    float belly=1.-smoothstep(-.43,-.05,vRay.y);
    float arc=.273+.14*sin(6.37*u-.91)+.15*u;
    float offset=abs(v-arc);
    float edge=min(v,1.-v);
    float wash=smoothstep(.04,.51,u)*(.49+.37*cos((v-arc)*7.));
    albedo=mix(ink,tide,wash);
    albedo=mix(albedo,vec3(.56,.71,.83),belly*(1.-smoothstep(.18,.39,u)));
    float rimline=(1.-smoothstep(.001,.011,edge))*smoothstep(.23,.49,u);
    float ribbon=(1.-smoothstep(.002,.017,offset))*smoothstep(.19,.314,u);
    float flare=.5+.5*cos(13.*u-1.6*vPose.x);
    float bead=length(vec2(fract(u*12.)-.5,(v-arc-.119)*4.6));
    float row=(1.-smoothstep(.046,.116,bead))*smoothstep(.25,.39,u);
    shine=light*(.63*rimline+.67*ribbon+.26*flare*ribbon+.056*wash)+row*pearl;
    // Left and right banks of five gills shadow the pale breast.
    if(vRay.y<0. && u<.28){
      float arch=5.*(v-.194-u*u*1.93)/.335;
      float throat=smoothstep(.061,.104,u)*(1.-smoothstep(.152,.231,u));
      float open=throat*step(0.,arch)*step(arch,5.)*(1.-smoothstep(.015,.203,abs(fract(arch)-.5)));
      albedo*=1.-.88*open;
      shine*=1.-open;
    }
    #ifdef VALE_FINE
    // Draw the pearl lace and a double arc in skin coordinates, so the
    // threads bend with the wings without coplanar geometry or extra draws.
    float lace=length(vec2(fract(u*25.+.33)-.5,(v-arc+.13+.04*sin(11.*u))*8.));
    float crest=(1.-smoothstep(.003,.009,abs(offset-.049)))*smoothstep(.25,.44,u);
    shine+=pearl*(.28*crest+.63*(1.-smoothstep(.035,.104,lace))*smoothstep(.26,.46,u));
    float grains=sin(123.*u+7.*sin(6.*v+u*6.));
    float veins=sin(46.*u+13.*(v-.7)*(v-.7));
    albedo*=1.+.071*grains+.086*veins;
    vec2 tile=vec2(u,v)*vec2(31.,14.);
    float seed=fract(sin(dot(floor(tile),vec2(94.61,115.2)))*8745.);
    float flake=length(fract(tile)-.5);
    float fleck=(1.-smoothstep(.007,.097,flake))*smoothstep(.64,.95,seed);
    shine+=pearl*fleck*.65*smoothstep(.06,.23,offset);
    #endif
    // The little star on the forehead is echoed along the central spine.
    vec2 star=vec2(u*7.2,abs(v-.175)*5.68);
    float jewel=sqrt(star.x)+sqrt(star.y);
    float inlay=1.-smoothstep(.024,.061,abs(jewel-.68));
    float locket=(1.-smoothstep(.015,.036,abs(length(star)-.429)))*.34;
    shine+=mix(light,pearl,.57)*(inlay+.83*(1.-smoothstep(.28,.53,jewel))+locket);
    shine+=light*.49*(1.-smoothstep(.001,.009,u))*smoothstep(.24,.37,v);
    // Set the head apart from the wing. Small flecks echo the tide
    // line between the eyes rather than forming a solid luminous bar.
    float brow=1.-smoothstep(.006,.017,abs(v-.03-.077*cos(6.82*u)));
    shine+=light*.49*brow*(1.-smoothstep(.13,.22,u));
    float cheek=length(vec2(fract(u*24.)-.5,(v-.105+u*.16)*17.));
    shine+=pearl*.71*(1.-smoothstep(.034,.129,cheek))*(1.-smoothstep(.14,.19,u));
  }else if(part<1.5){
    albedo=mix(ink,tide,vSeal.y);
    shine=light*(.061*max(0.,vSeal.z)+.39*smoothstep(.71,.97,vSeal.y));
    shine+=light*.51*(1.-smoothstep(.04,.17,abs(vSeal.z-.4)))*vSeal.y;
  }else if(part<2.5){
    albedo=mix(ink,tide,.32);
    shine=light*.19+vec3(.879,.54,.119)*smoothstep(.62,.97,vSeal.z);
  }else if(part<4.5){
    albedo=vec3(.005,.007,.021);
    if(part>3.5 && vRay.z>1.205){
      vec2 q=vSeal.yz;
      float iris=1.-smoothstep(.607,.745,length(q));
      float pupil=smoothstep(.412,.5,length(q*vec2(1.39,.93)));
      float glint=1.-smoothstep(.052,.18,length(q-vec2(-.18,.17)));
      float fleck=1.-smoothstep(.021,.092,length(q-vec2(.115,.28)));
      shine=vec3(.915,.37,.062)*iris*pupil*(.83-.86*q.y)+pearl*(glint+.43*fleck);
    }
  }else{
    bool fluke=part>6.5;
    albedo=mix(ink,tide,vSeal.y);
    shine=light*(fluke?.36:.037+.27*vSeal.y)+pearl*.51*smoothstep(.74,1.,vSeal.y);
  }
  float sheen=pow(max(0.,dot(normal,vec3(-.316,.68,.655))),9.);
  outgoingLight=outgoingLight*albedo+.142*albedo+light*rim*.076+vec3(.17,.169,.27)*sheen+shine*(.69+.36*twilight+answer*.79);
  #include <opaque_fragment>
`

export function starRayPod(low, dusk) {
  const g = rayFoil(low)
  const pose = new T.InstancedBufferAttribute(new Float32Array(9), 3)
  g.setAttribute('mood', pose.setUsage(T.DynamicDrawUsage))
  const material = new T.MeshPhongMaterial({ side: T.DoubleSide, shininess: 37 })
  if (!low) material.defines = { VALE_FINE: 1 }
  material.customProgramCacheKey = () => 'moonsail-rays'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.twilight = dusk
    shader.vertexShader =
      varyings +
      'attribute vec3 seal, mood;\n' +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', bend)
        .replace('#include <begin_vertex>', 'vec3 transformed = flexed;')
    shader.fragmentShader =
      varyings +
      'uniform float twilight;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', luminous)
  }
  const rays = new T.InstancedMesh(g, material, 3)
  rays.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rays.name = 'Moonsail · Star rays'
  rays.boundingSphere = new T.Sphere(new T.Vector3(0, 15, 19), 52)
  return rays
}
