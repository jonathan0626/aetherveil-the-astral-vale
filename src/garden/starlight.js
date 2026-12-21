import * as T from 'three'
import { gardenBeds, parkLamps } from './layout.js'
import { inlays } from './court.js'

// One transparent draw, with fixed world-space artwork and camera-facing
// moths. Hiding the entire effect never changes the collision or picking set.
const vertexShader = `
attribute vec4 style;
uniform float clockTime, night;
uniform vec2 walker;
varying vec2 point;
varying vec3 color;
varying float alpha,kind,flap;
void main(){
 kind=style.x;
 float size=style.y, seed=style.z;
 vec3 p=position;
 vec3 gold=vec3(1.,.77,.36),mint=vec3(.43,1.,.98);
 point=uv;
 flap=1.;
 alpha=style.w;
 color=gold;
 if(kind==0.){
  float ray=.5+.5*cos(uv.x*12.56637+seed-clockTime*.56);
  float nearby=1.-smoothstep(.25,2.3,distance(p.xz,walker));
  alpha*=.04+.32*night+(.38+.21*night)*pow(ray,9.)+.62*nearby;
  color=mix(gold,mint,night*(.84-.76*nearby));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  return;
 }
 if(kind==1.){
  // Fixed lamps, lit by an optically soft pool at the glass.
  color=vec3(1.,.69,.28);
  alpha*=night*(.97+.03*sin(seed+clockTime*1.24));
 }else{
  float t=clockTime*(.48+.19*fract(seed*9.))+seed;
  float slow=sin(t);
  if(kind==2.){
   size*=1.+.32*night;
   p.y+=slow*.28+.19*cos(seed+t*1.8);
   p.x+=.56*sin(t*.76);
   p.z+=.63*cos(t*.85);
   color=fract(seed*4.)<.5?mix(vec3(1.,.85,.38),gold,night):mix(vec3(1.,1.,.89),mint,night);
   float pulse=.5+.5*cos(2.3*t+seed);
   alpha*=(.58+.42*night)*(.27+.73*pulse*pulse);
  }else{
   // Walkers stir the moths above the beds. The envelope is continuous
   // even while skating across the outer cloister.
   float lift=1.-smoothstep(.5,2.75,distance(p.xz,walker));
   p.y+=.23*slow+.16*sin(t*2.9)+.9*lift;
   p.x+=1.07*cos(t*.85)+lift*.45;
   p.z+=.62*sin(t*1.56);
   flap=.21+.79*abs(sin(t*7.2));
   color=mix(seed<3.?vec3(1.,.64,.32):vec3(.54,.46,1.),seed<3.?gold:mint,night);
  }
 }
 vec4 v=modelViewMatrix*vec4(p,1.);
 vec2 q=uv*size;
 if(kind==3.) q.y+=q.x*.40*sin(seed+clockTime*.86);
 if(kind==1.) v.z+=size*.28;
 v.xy+=q;
 gl_Position=projectionMatrix*v;
}`
const fragmentShader = `
varying vec2 point;
varying vec3 color;
varying float alpha,kind,flap;
void main(){
 float a=alpha,brightness=0.;
 vec3 ink=color;
 if(kind==0.){
  float y=abs(point.y);
  float engraving=1.-smoothstep(.03,.19,y);
  float stars=1.-smoothstep(.02,.46,abs(fract(point.x*24.+.5)-.5)*5.+y);
  brightness=engraving*.28+stars;
  a*=.73*engraving+.30*(1.-smoothstep(.0,1.,y))+stars;
 }else{
  float d=dot(point,point),haze=max(0.,1.-d);
  haze=haze*haze*haze;
  if(kind==1.){
   a*=.61*haze+.26*(1.-smoothstep(.0,.058,d));
   brightness=.55*haze;
  }else if(kind==2.){
   float star=1.-smoothstep(.03,.16,abs(point.x*point.y)*3.+d*.15);
   float core=1.-smoothstep(.01,.16,d);
   a*=max(star,core)+.41*haze;
   brightness=max(star,core);
  }else{
   vec2 p=vec2(abs(point.x)/flap,point.y);
   vec2 wing=vec2(p.x*.76+p.y*.65,-p.x*.65+p.y*.76);
   float fore=length((wing-vec2(.57,-.05))*vec2(2.17,3.94));
   float rear=length((p-vec2(.29,-.19))*vec2(4.18,4.63));
   float mask=min(fore,rear);
   float body=1.-smoothstep(.02,.08,p.x+.35*abs(p.y));
   a*=1.-smoothstep(.74,1.,mask)+body+.34*haze;
   brightness=max(body,.62*(1.-smoothstep(.14,.8,mask)));
  }
 }
 gl_FragColor=vec4(mix(ink,vec3(1.,1.,.88),min(1.,brightness)),min(1.,a));
}`

export class ParkStarlight {
  constructor(scene, model, low = false) {
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
    const positions = [],
      styles = [],
      uvs = [],
      indices = []
    const vertex = (x, y, z, u, v, k, size, seed, a) => {
      positions.push(x, y, z)
      uvs.push(u, v)
      styles.push(k, size, seed, a)
    }
    const quad = (i) => indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    const sprite = (x, y, z, k, r, s, a) => {
      quad(positions.length / 3)
      for (const v of [-1, 1]) for (const u of [-1, 1]) vertex(x, y, z, u, v, k, r, s, a)
    }
    // Narrow strips avoid costly full-plaza transparent quads on mobile.
    for (let band = 0; band < inlays.length; band++) {
      const r = inlays[band],
        segments = low ? 56 : 96
      for (let i = 0; i <= segments; i++) {
        const u = i / segments,
          t = u * 2 * Math.PI
        if (i < segments) quad(positions.length / 3)
        for (const side of [-1, 1]) {
          const radius = r + side * (band < 2 ? 0.22 : 0.165)
          vertex(
            radius * Math.sin(t),
            -0.006,
            radius * Math.cos(t),
            u,
            side,
            0,
            0,
            band * 1.5,
            band < 2 ? 0.93 : 0.69,
          )
        }
      }
    }
    parkLamps.forEach(([x, z], i) => sprite(x, 2.37, z, 1, 1.31, i, 0.95))
    model.groveLights.forEach(([x, y, z], i) => sprite(x, y, z, 1, y < 0 ? 0.31 : 0.54, i, 0.87))
    if (!reduced) {
      for (let i = 0; i < (low ? 48 : 112); i++) {
        const seed = i * 2.39996,
          r = 3.47 + ((i * 0.618034) % 1) * 8.65
        sprite(
          Math.sin(seed) * r,
          0.64 + ((i * 0.431) % 1) * 1.77,
          Math.cos(seed) * r,
          2,
          i % 4 ? 0.092 : 0.155,
          seed,
          1,
        )
      }
      for (const [i, b] of gardenBeds.entries())
        for (let j = 0; j < (low ? 1 : 3); j++) {
          const t = b.start + (b.end - b.start) * (0.18 + j * 0.31)
          sprite(
            6.41 * Math.sin(t),
            1.11 + j * 0.19,
            6.41 * Math.cos(t),
            3,
            0.215,
            (i * 1.71 + j * 2.36) % 6.28,
            1,
          )
        }
    }
    const g = new T.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('style', new T.Float32BufferAttribute(styles, 4))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    this.uniforms = {
      clockTime: { value: 0 },
      night: { value: 0 },
      walker: { value: new T.Vector2(0, 0) },
    }
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        toneMapped: false,
      }),
    )
    this.reduced = reduced
    this.mesh.name = 'Starlight / threshold, moon moths and lanterns'
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
    scene.add(this.mesh)
  }
  update(dt, night, position) {
    this.uniforms.night.value = night
    if (!this.reduced) {
      this.uniforms.clockTime.value += dt
      this.uniforms.walker.value.set(position.x, position.z)
    }
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
