import * as T from 'three'
import { spirits } from './bond.js'

// The same seven calligraphic seals appear in the viewer and at the point
// of impact. One reusable camera-facing quad, only drawn during a pulse.
export function spiritArt(scene, preview = false) {
  const age = { value: 1 },
    ink = { value: new T.Color() },
    shape = { value: 0 },
    lastForm = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { age, ink, shape, lastForm },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 p;
    void main(){
     p=uv*2.-1.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 p;
    uniform float age,shape,lastForm;
    uniform vec3 ink;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    float traceLine(float d,float w){
      return w*w/(d*d+w*w);
    }
    vec2 fold(vec2 v, float n){
      float tau=6.2831853/n;
      float a=mod(atan(v.y,v.x)+tau*.5,tau)-tau*.5;
      return length(v)*vec2(cos(a),abs(sin(a)));
    }
    void main(){
      float d=length(p);
      if(d>.995)discard;
      float a=atan(p.y,p.x);
      float s=1.-pow(1.-age,4.);
      float fade=(1.-smoothstep(.48,1.,age))*smoothstep(0.,.08,age);
      float radius=.58+.19*s+.1*age;
      vec2 q=p/radius;
      float r=length(q);
      float outer=traceLine(r-1.,.006)*.62+.28*traceLine(r-.945,.003);
      float field=0.;
      if(shape<.5){
       // Starfall, rotating four-point stars and sweeping comet tails.
       vec2 star=abs(fold(turn(age*.86)*q,8.)-vec2(.81,0.));
       field=.008/(star.x*star.y*60.+dot(star,star)+.004);
       field+=traceLine(r-.68-.15*cos(a*4.+3.*age),.009)*.75;
       field+=.66*traceLine(r-.94,.032)*pow(max(0.,cos(3.*a+age*12.)),9.);
      }else if(shape<1.5){
       // Two rings of tapered petals spiralling in opposite directions.
       vec2 v=fold(turn(.83*age)*q,7.);
       vec2 w=fold(turn(-.67*age)*q,14.);
       float petal=length((v-vec2(.68,0.))*vec2(3.6,7.6))+.3*abs(v.x-.68);
       field=traceLine(petal-1.,.069)+.24*smoothstep(.7,1.,petal)*(1.-smoothstep(.9,1.,petal));
       field+=traceLine(length((w-vec2(.99,0.))*vec2(8.,17.))-1.,.16)*.7;
       field+=.38*traceLine(r-.68-.18*cos(7.*a+5.81*age),.018);
      }else if(shape<2.5){
       // Rime's six crystalline branches and forked barbs.
       vec2 b=fold(turn(age*.27)*q,6.);
       field=traceLine(b.y,.013)*step(.3,b.x)*step(b.x,1.15);
       field+=traceLine(abs(b.x-.66-b.y),.011)*step(b.y,.24);
       field+=traceLine(abs(b.x-.48-b.y),.011)*step(b.y,.18);
       field+=traceLine(abs(b.x-.73),.007);
       field+=traceLine(abs(b.x-1.)+b.y-.09,.014);
      }else if(shape<3.5){
       // A solar dial with a broken inner band and long gilded rays.
       vec2 b=fold(turn(.3*age)*q,16.);
       field=traceLine(abs(b.x-.926)*.29+b.y-.063,.009);
       field+=traceLine(b.y,.008)*step(.61,b.x)*step(b.x,.89);
       field+=traceLine(r-.74,.018)*smoothstep(-.93,-.7,cos(8.*a+2.4*age));
       field+=traceLine(r-.61,.008);
      }else if(shape<4.5){
       // A procession of four waxing moons.
       vec2 m=fold(turn(.62*age)*q,4.)-vec2(.64,0.);
       float arc=length(m)-.28,cut=length(m+vec2(.1,0.))-.3;
       field=traceLine(max(arc,-cut),.013)+.4*step(arc,0.)*step(0.,cut);
       field+=traceLine(r-.895,.006);
      }else if(shape<5.5){
       // Swept pinions, with a rising inner flame.
       vec2 f=fold(turn(r*1.35-age*.9)*q,11.);
       field=traceLine(abs(f.x-.66)*.37+f.y-.122,.014);
       field+=traceLine(f.y,.009)*smoothstep(.38,.85,r);
       field+=traceLine(r-.48-.035*sin(a*11.+age*8.),.015);
      }else if(shape<6.5){
       // Leaf pairs growing along a spiral.
       vec2 l=fold(turn(.25*age)*q,7.);
       field=traceLine(l.y,.008)*step(.23,l.x);
       vec2 v=turn(-.75)*(l-vec2(.63,.13));
       field+=traceLine(length(v*vec2(1.,2.5))-.2,.012);
       field+=traceLine(length((l-vec2(.91,0.))*vec2(1.,1.7))-.095,.012);
      }else{
       // Silk tightens around the target in two counter-rotating loops.
       vec2 u=turn(age*1.4)*q, v=turn(-age*1.4)*q;
       vec2 loom=vec2(1.12,2.9-.9*age);
       field=traceLine(length(u*loom)-1.,.014)+traceLine(length(v*loom.yx)-1.,.014);
       field+=traceLine(r-.71-.12*cos(6.*a+age*9.),.009);
       field+=traceLine(abs(q.x)*2.+abs(q.y)-.25,.02);
      }
      vec2 dust=fold(turn(-age*.68)*q,23.)-vec2(1.08-.13*cos(a*11.+age*4.),0.);
      field+=.00032/(dot(dust,dust)+.0002);
      if (lastForm>.5) {
        vec2 sparks=abs(fold(turn(age*.78)*q,12.)-vec2(.66,0.));
        field+=.0028/(sparks.x*sparks.y*90.+dot(sparks,sparks)+.0014);
        outer+=traceLine(r-1.07-.032*sin(12.*a-age*9.),.008)*.86;
      }
      float glow=.21*traceLine(r-.85,.17);
      gl_FragColor=vec4((.27+ink)*(.82*field+glow)+vec3(1.,.85,.54)*outer,fade*(1.-smoothstep(.92,.995,d)));
    }`,
  })
  const seal = new T.Mesh(new T.PlaneGeometry(), material)
  seal.visible = false
  seal.renderOrder = 3
  scene.add(seal)
  function trigger(id, tint, point, form) {
    age.value = 0
    lastForm.value = form === 3 ? 1 : 0
    shape.value = spirits.findIndex((d) => d.id === id)
    ink.value.set(tint)
    seal.position.copy(point)
    seal.scale.setScalar((preview ? 1.46 : 3.85) * (form === 3 ? 1.22 : form === 2 ? 1.14 : 1))
    seal.visible = true
  }
  function tick(dt, camera) {
    if (!seal.visible) return
    age.value = Math.min(1, age.value + dt / (preview ? 1.65 : 0.78))
    seal.visible = age.value < 1
    seal.quaternion.copy(camera.quaternion)
  }
  return {
    seal,
    trigger,
    tick,
    clear: () => {
      seal.visible = false
    },
  }
}
