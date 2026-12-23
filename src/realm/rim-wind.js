import * as T from 'three'
import { radius, surface } from './valley.js'

// A few separated gusts follow the contour of the pass. Higher currents catch
// the light above the pass for broom riders. The last value is the number of
// gusts in a full turn, so their phase matches at the seam.
const streams = [
  // inset, clearance, minimum elevation, half width, gold, repeats
  [17, 1.55, 0, 0.48, 0, 87],
  [11, 2.15, 0, 0.35, 1, 103],
  [4, 3.6, 0, 1.18, 0, 58],
  [6, 8, 110, 1.3, 0, 55],
  [8, 5.1, 0, 0.72, 0, 66],
  [14, 6, 91, 0.51, 1, 71],
]

export function rimWind(scene, low) {
  const count = low ? 4 : streams.length
  const subdivisions = low ? 4 : 8
  const knots = 32
  const heights = new Float32Array(knots + 4)
  const span = knots * subdivisions
  const strips = count * (span + 1) * 2
  const dust = low ? 20 : 32
  const n = strips + 9 * dust * 4
  const points = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  const bands = new T.BufferAttribute(new Float32Array(n * 4), 4)
  const index = []
  for (let i = 0; i < count; i++) {
    const [, , , width, gold, repeats] = streams[i]
    for (let j = 0; j <= span; j++) {
      const k = 2 * (i * (span + 1) + j)
      bands.setXYZW(k, -width, gold, repeats, i)
      bands.setXYZW(k + 1, width, gold, repeats, i)
      if (j) index.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  // A walker facing a steep climb sees windblown flecks before the crest.
  // Keep the short glints in the ribbon batch. Zero repeats marks a fleck.
  for (let k = strips; k < n; k += 4) {
    bands.setXYZW(k, -0.051, 1, 0, 0)
    bands.setXYZW(k + 1, 0.051, 1, 0, 0)
    bands.setXYZW(k + 2, -0.051, 1, 0, 1)
    bands.setXYZW(k + 3, 0.051, 1, 0, 1)
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', points)
  geometry.setAttribute('band', bands)
  geometry.setIndex(index)
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 band;
      uniform float clock;
      varying vec4 flow;
      void main(){
        vec3 p=position;
        // The glints travel in the direction of increasing polar angle.
        float phase=p.z*band.z+band.w*.318;
        float t=clock*(.29+.056*band.y+.013*band.w);
        float angle=p.z*6.2831853;
        vec3 radial=vec3(cos(angle),0.,sin(angle));
        p=radial*p.x+vec3(0.,p.y,0.);
        float fade;
        if(band.z==0.){
          float age=fract(clock*.72+position.x*1.17+position.z*69.);
          p+=vec3(-radial.z,0.,radial.x)*(4.8*(age-.5)+band.w*.23);
          p.y+=.43*sin(age*3.14159);
          fade=smoothstep(0.,.32,age)*(1.-smoothstep(.64,1.,age));
          phase=band.w; t=0.;
        }else{
          p.y+=.56*sin(6.2831853*(phase-.29*t))+.18*sin(12.56637*(phase-.4*t));
        }
        vec3 eye=cameraPosition-p;
        float d=length(eye);
        vec3 across=cross(vec3(-radial.z,0.,radial.x),eye);
        // Billboard the narrow edge so the current reads from above too.
        p+=band.x*across/max(.1,length(across));
        if(band.z==0.) fade*=smoothstep(.65,1.65,d)*(1.-smoothstep(5.,8.,d));
        else fade=smoothstep(1.8,5.5,d)*(1.-smoothstep(36.,74.,d));
        flow=vec4(phase-t,sign(band.x),band.y,fade);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec4 flow;
      void main(){
        float u=fract(flow.x);
        float arc=smoothstep(.12,.81,u)*(1.-smoothstep(.81,.92,u));
        float v=abs(flow.y);
        float halo=(1.-v)*(1.-v);
        float filament=1.-smoothstep(0.,.105+.065*arc,v);
        float glint=1.-smoothstep(0.,.016,abs(u-.815));
        float light=arc*(.135*halo+.49*filament+glint*.44*halo);
        vec3 pigment=mix(vec3(.027,.91,.69),vec3(1.56,.54,.067),flow.z);
        gl_FragColor=vec4(pigment,light*flow.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const veil = new T.Mesh(geometry, material)
  veil.name = 'Ridge currents'
  veil.visible = veil.frustumCulled = false
  scene.add(veil)
  let centre = Infinity
  function update(time, player) {
    const d2 = player.x * player.x + player.z * player.z
    veil.visible = d2 > (radius - 92) ** 2
    if (!veil.visible) return
    clock.value = time
    // Shift a fixed window only when the player travels about ten metres.
    // Its ends remain outside the fade interval, even at the coarsest setting.
    const step = Math.atan2(player.z, player.x) * (512 / (2 * Math.PI))
    if (Math.abs(step - centre) < 2) return
    centre = Math.round(step)
    let k = 0
    for (let i = 0; i < count; i++) {
      const [inset, clearance, floor] = streams[i]
      const r = radius - inset
      // A cubic B-spline softens the wind's path over the small crags.
      // Both presets share the same control points at six-metre intervals.
      const first = centre - knots / 2
      for (let j = 0; j < heights.length; j++) {
        const a = (2 * Math.PI * (first + j - 1)) / 512
        heights[j] = Math.max(floor, surface(r * Math.cos(a), r * Math.sin(a)) + clearance)
      }
      for (let j = 0; j <= span; j++) {
        const turn = (first + j / subdivisions) / 512
        const b = Math.floor(j / subdivisions)
        const t = j / subdivisions - b
        const s = 1 - t
        const h =
          (s ** 3 * heights[b] +
            (4 - 6 * t * t + 3 * t ** 3) * heights[b + 1] +
            (4 - 6 * s * s + 3 * s ** 3) * heights[b + 2] +
            t ** 3 * heights[b + 3]) /
          6
        points.setXYZ(k++, r, h, turn)
        points.setXYZ(k++, r, h, turn)
      }
    }
    for (let i = centre - 4; i <= centre + 4; i++) {
      const turn = i / 512
      const x = Math.cos(turn * Math.PI * 2)
      const z = Math.sin(turn * Math.PI * 2)
      for (let j = 0; j < dust; j++) {
        const r = radius - 27 + ((j + 0.5) / dust) * 31
        const h = surface(r * x, r * z) + 1.22 + Math.sin(13 * r + 61 * Math.PI * 2 * turn)
        for (let v = 0; v < 4; v++) points.setXYZ(k++, r, h, turn)
      }
    }
    points.needsUpdate = true
  }
  return { update }
}
