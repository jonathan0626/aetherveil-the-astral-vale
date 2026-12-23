import * as T from 'three'
import { prng } from './valley.js'

// A skydome evaluated from world rays, so the horizon stays fixed as the pilot
// moves. The cloud layers, moon phase, airglow and star field share one noise map.
export function firmament(scene) {
  const random = prng(849)
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => random() * 256),
    256,
    256,
    T.RedFormat,
  )
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  // A meteor is a short arc at infinity. Move the head in angular units so
  // its tail stays fixed in the sky while the player turns or flies.
  const shower = Array.from({ length: 4 }, () => new T.Vector4())
  const tangent = shower.map(() => new T.Vector3())
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      noiseMap: { value: noise },
      clock: { value: 0 },
      dusk: { value: 0 },
      sunRay: { value: new T.Vector3(-0.83, 0.39, 0.39) },
      aurora: { value: 0 },
      shower: { value: shower },
      tangent: { value: tangent },
    },
    vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader: `
      varying vec3 dir;
      uniform sampler2D noiseMap;
      uniform float clock,dusk,aurora;uniform vec3 sunRay;
      uniform vec4 shower[4];
      uniform vec3 tangent[4];
      vec3 meteor(vec3 d,vec4 head,vec3 along){
        vec3 delta=head.xyz-d;
        float t=dot(delta,along);
        float trail=clamp(t,0.,.216);
        float w=length(delta-trail*along-.5*trail*trail*head.xyz);
        float fade=1.-smoothstep(.0,.216,trail);
        float grain=1.+.13*sin(trail*361.+clock*32.);
        float core=1.-smoothstep(.0,.0021,w);
        float light=exp(-w*190.);
        return head.w*fade*grain*((.18*light+.62*core)*vec3(.54,.82,1.)+
          vec3(1.,.87,.64)*exp(-length(delta)*178.));
      }
      float n(vec2 p){return texture2D(noiseMap,(p+.5)/256.).r;}
      float fb(vec2 p){
        mat2 m=mat2(1.64,1.21,-1.21,1.64);
        return .5*n(p)+.27*n(m*p)+.15*n(m*m*p)+.08*n(m*m*m*p);
      }
      vec3 sky(vec3 d){
        float h=max(0.,d.y);
        vec3 moon=normalize(vec3(.49,.4,-1.));
        vec3 sun=normalize(sunRay);
        float s=max(0.,dot(sun,d));
        float m=length(d-moon);
        float u=pow(s,4.);
        vec3 twilight=mix(vec3(1.,.73,.59),vec3(.69,.69,.92),.65-.35*u);
        vec3 horizon=mix(twilight,vec3(.32,.38,.62),dusk);
        vec3 c=mix(horizon,mix(vec3(.27,.37,.65),vec3(.085,.135,.31),dusk),smoothstep(.0,.51,h));
        c=mix(c,mix(vec3(.06,.12,.31),vec3(.018,.027,.115),dusk),smoothstep(.3,.93,h));
        c+=vec3(.53,.25,.08)*(pow(s,20.)*.9+pow(s,200.)*.6)*(1.-dusk);
        c+=vec3(1.,.84,.57)*(1.-dusk)*(1.-smoothstep(.00015,.0003,1.-s));
        vec2 cel=d.xz/(h+.36);
        vec2 cloud=d.xz/(h+.075);
        float vapor=fb(cloud*vec2(1.7,3.4)+clock*vec2(.008,.002));
        vapor+=.1*fb(cloud*14.+vec2(clock*.01,0.));
        float v=smoothstep(.50,.69,vapor)*(.7-.49*h)*smoothstep(.01,.09,h);
        vec3 painter=mix(vec3(.95,.75,.82),vec3(.44,.45,.69),smoothstep(.55,.84,vapor));
        c=mix(c,painter*(1.-.52*dusk)+vec3(.32,.14,.03)*u*(1.-dusk),v);
        // Aurora drifts across the sky in curtains of varying heights.
        float a=cel.x*3.8+cel.y*.76+clock*.025;
        float ribbon=h-.54-.105*sin(a)-.039*sin(2.7*a)-.12*(n(vec2(a*4.,.05*clock))-.5);
        float band=smoothstep(-.08,.02,ribbon)*exp(-abs(ribbon)*9.);
        band*=.57+.6*n(vec2(a*68.,clock*.18));
        c+=mix(vec3(.06,.72,.55),vec3(.43,.18,.6),smoothstep(0.,.18,ribbon))*
           band*(.25+.62*dusk+.57*aurora);
        vec2 pix=cel*240.;
        float rnd=n(floor(pix));
        float dotStar=1.-smoothstep(.0,.31,length(fract(pix)-.5));
        c+=vec3(.95,.94,1.)*dotStar*step(.979,rnd)*(.55+.38*sin(270.*rnd+clock*1.3))*(.13+.87*dusk)
          *smoothstep(.10,.51,h);
        if(h>.11)for(int i=0;i<4;i++){
          if(shower[i].w>0.&&dot(d,shower[i].xyz)>.967)
            c+=meteor(d,shower[i],tangent[i])*(1.-v);
        }
        // A ringed satellite. Front and back halves of the ring occult the disk.
        vec3 east=normalize(cross(moon,vec3(0.,1.,0.)));
        vec2 uv=vec2(dot(d,east),dot(d,cross(east,moon)))/.094;
        vec2 plane=mat2(.936,-.352,.352,.936)*uv;
        float rings=length(plane*vec2(1.,5.1));
        float dust=smoothstep(1.18,1.27,rings)*(1.-smoothstep(1.98,2.08,rings));
        dust*=.22+.29*n(vec2(rings*150.,4.))+.15*sin(rings*33.);
        dust+=.46*(1.-smoothstep(.0,.018,abs(rings-2.23)));
        c+=vec3(.24,.31,.46)*exp(-m*10.);
        if(m<.28){
          if(plane.y>0.) c+=dust*vec3(.72,.7,.62);
          vec3 normal=vec3(uv,sqrt(max(.0,1.-dot(uv,uv))));
          float light=clamp(dot(normal,normalize(vec3(-.7,.46,.62)))*.73+.27,0.,1.);
          float rock=fb(uv*4.)*.65+.35*fb(uv*24.);
          vec3 face=mix(vec3(.35,.45,.71),vec3(1.08,1.02,.94),light);
          face*=.82+.33*rock;
          face+=vec3(.23,.34,.39)*pow(1.-normal.z,2.);
          c=mix(c,face,1.-smoothstep(.092,.095,m));
          if(plane.y<=0.) c+=dust*vec3(.68,.68,.54);
        }
        return c;
      }
      void main(){
        gl_FragColor=vec4(pow(max(vec3(0.),sky(normalize(dir))),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(1000, 42, 24), material)
  dome.frustumCulled = false
  dome.renderOrder = 100
  scene.add(dome)
  return (time, dusk, completed, hour = 9) => {
    const phase = ((hour - 6) * Math.PI) / 12
    material.uniforms.sunRay.value.set(Math.cos(phase), Math.sin(phase) * 0.9, 0.39)
    for (let i = 0; i < shower.length; i++) {
      const head = shower[i]
      const epoch = time + 0.58 + i * 2.25,
        cycle = completed ? 4.7 : 10.2
      const age = epoch % cycle
      if (age > 1.68 || (!completed && i > 1)) {
        head.w = 0
        continue
      }
      const azimuth = -0.74 + Math.floor(epoch / cycle) * 2.4 + i * 1.09 + age * 0.38
      const elevation = 0.65 - age * 0.225 + 0.09 * Math.sin(i * 43)
      const x = Math.sin(azimuth),
        z = -Math.cos(azimuth)
      const h = Math.sin(elevation),
        r = Math.cos(elevation)
      head.set(x * r, h, z * r, Math.min(1, age * 4, (1.68 - age) * 1.8) * (0.45 + 0.58 * dusk))
      tangent[i]
        .set(-z * r * 0.38 + x * h * 0.225, -r * 0.225, x * r * 0.38 + z * h * 0.225)
        .normalize()
    }
    material.uniforms.clock.value = time
    material.uniforms.dusk.value = dusk
    material.uniforms.aurora.value = completed ? 1 : 0
  }
}
