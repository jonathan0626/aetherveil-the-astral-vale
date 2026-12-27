import * as T from 'three'
import { erosion } from './causeway-weather.js'

// Bake static lighting in market-local metres. Red stores diffuse lamp pools,
// green and blue hold two height bands of luminous glass, alpha is occlusion.
// The same texture lights every batch without adding lights or render passes.
function atlas(low, sources, walls) {
  const size = low ? 128 : 256
  const scale = size / 64
  const bytes = new Uint8Array(size * size * 4)
  const falloff = Float32Array.from({ length: 256 }, (_, i) => 255 * Math.exp(-i / 64))
  function stamp(x, z, rx, rz, draw) {
    const i0 = Math.max(0, Math.floor((x - rx + 32) * scale))
    const i1 = Math.min(size, Math.ceil((x + rx + 32) * scale))
    const j0 = Math.max(0, Math.floor((z - rz + 32) * scale))
    const j1 = Math.min(size, Math.ceil((z + rz + 32) * scale))
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        draw((j * size + i) * 4, (i + 0.5) / scale - 32 - x, (j + 0.5) / scale - 32 - z)
      }
  }
  for (const { x, y, z, power, pane } of sources) {
    const high = y > 3.68
    const radius = high ? 3.04 : 2.18
    const soft = power * (high ? 0.074 : pane ? 0.2 : 0.41)
    const width = pane ? 0.71 : low ? 0.42 : 0.34
    const channel = high ? 2 : 1
    const diffuseRate = 64 / (radius * radius)
    const reflectionRate = 64 / (width * width)
    stamp(x, z, 2 * radius, 2 * radius, (i, a, b) => {
      const d2 = a * a + b * b
      const diffuse = Math.floor(d2 * diffuseRate),
        reflection = Math.floor(d2 * reflectionRate)
      if (diffuse < 256) bytes[i] = Math.min(255, bytes[i] + Math.round(soft * falloff[diffuse]))
      if (reflection < 256)
        bytes[i + channel] = Math.min(
          255,
          bytes[i + channel] + Math.round(power * falloff[reflection]),
        )
    })
  }
  for (const { x, z, w, d } of walls) {
    stamp(x, z, w / 2 + 2, d / 2 + 2, (i, a, b) => {
      const dx = Math.max(0, Math.abs(a) - w / 2)
      const dz = Math.max(0, Math.abs(b) - d / 2)
      const shade = 212 * Math.exp(-2.8 * Math.sqrt(dx * dx + dz * dz))
      bytes[i + 3] = Math.max(bytes[i + 3], shade)
    })
  }
  const map = new T.DataTexture(bytes, size, size)
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const lighting = (metal) => `
  vec3 p=vLane;
  vec4 pool=texture2D(lamps,p.xz/64.+.5);
  vec3 ember=vec3(1.,.457,.149)*lampPower;
  float ground=1.-smoothstep(.1,1.38,p.y);
  float occlusion=1.-ground*(.6*pool.a+.12);
  float beam=pool.r*(1.-smoothstep(2.8,6.8,p.y))*${metal ? '0.26' : '1.0'};
  outgoingLight+=ember*beam*(.054+diffuseColor.rgb*1.28);
`

// Trace a reflected ray up to window and lantern height. Rough cobbles
// break up long glints and the gaps between them remain dark.
const wetStone = `
  vec3 eye=normalize(cameraPosition-(p+marketOrigin));
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec3 wear=texture2D(grainMap,p.xz*vec2(.21,.169)).rgb;
  vec3 grit=texture2D(grainMap,p.xz*vec2(1.16,.94)).rgb;
  float joint=smoothstep(.026,.11,diffuseColor.r);
  float wet=.14+.75*smoothstep(.48,.67,wear.r*.76+grit.r*.24);
  vec2 ripple=(wear.gb-.5)*.093+(grit.gb-.5)*.058;
  vec3 damp=normalize(vec3(ripple.x,1.,ripple.y)+n*.24);
  vec3 ray=reflect(-eye,damp);
  vec2 slope=ray.xz/max(.075,ray.y);
  vec2 base=p.xz/64.+.5;
  float lampsInStreet=texture2D(lamps,base+slope*(2.35/64.),-.98).g;
  float lampsAbove=texture2D(lamps,base+slope*(4.76/64.),-.98).b;
  float grazing=pow(1.-clamp(eye.y,0.,1.),2.);
  float gloss=(.13+.87*joint)*wet*(.095+grazing);
  vec3 sky=vec3(.164,.212,.37)*smoothstep(.08,.43,ray.y);
  outgoingLight*=.87-.21*wet+.185*grit.r;
  outgoingLight+=gloss*(sky+ember*(lampsInStreet*1.76+lampsAbove*1.42));
`

const timber = `
  // On the inn floor expose individual boards and narrow worn edges.
  if(p.y>0. && p.y<.09 && p.x>8.42 && abs(p.z)<5.65){
    float plank=abs(fract(p.z*3.16)-.5);
    float gap=smoothstep(.448,.5,plank);
    float bevel=exp(-1900.*(plank-.43)*(plank-.43));
    float board=floor(p.z*3.16);
    float grain=texture2D(grainMap,p.xz*vec2(.14,1.21)).r;
    outgoingLight*=vec3(1.19,1.35,1.24)*(.82+.29*grain+.08*sin(71.*board)-.52*gap+.29*bevel);
  }
`

// Follow the seam spacing of the awnings, including the return over the
// ridge. The two bands of piping run on the fabric itself at every fold.
const brocade = `
  if(p.x< -8.45 && p.x> -12.24 && p.y>2.64 && p.y<4.1 && abs(abs(p.z)-3.3)<2.43) {
    float seam=abs(fract((abs(p.z)-3.3)/.44)-.5)*.44;
    float width=max(.0015, fwidth(seam));
    float thread=texture2D(grainMap,vec2(p.z*1.7,(p.y-p.x)*2.3)).r;
    float pleat=smoothstep(.0,.12,seam);
    outgoingLight *= (.68+.36*pleat)*(.88+.24*thread);
    float piping = min(abs(seam-.026),abs(abs(p.y-3.101)-.025));
    float trim = 1.-smoothstep(.003,.005+width,piping);
    outgoingLight += vec3(.62,.34,.086)*trim*smoothstep(.03,.19,gl_FragCoord.w)*(.52+.45*thread);
  }
`

// The lamp atlas is also the light source for the brass. The reflected
// oblique highlight is broad to keep the tiny mouldings stable in motion.
const brass = `
  vec3 view = normalize(cameraPosition-(marketOrigin+p));
  vec3 n = inverseTransformDirection(normal,viewMatrix);
  float edge = 1.-abs(dot(n,view));
  float band = smoothstep(.28,.86,reflect(-view,n).y);
  outgoingLight += diffuseColor.rgb*vec3(.81,.57,.36)*(.063+.34*band+.28*edge*edge);
`

const runner = `
  // The high street and two shorter runners share the same woven selvage.
  // Inverse-rotate the side paths about the dial. Keep the central ribbon
  // subdued under the reticle and fade the fine stitchwork at grazing angles.
  if(p.y>.045 && p.y<.063 && p.x>-7. && p.x<2.11) {
    vec2 uv = abs(p.xz);
    bool aisle = p.y < .055;
    if(!aisle) uv = abs(mat2(1.,2.,-2.,1.)*uv)*.4472136;
    float u = (aisle ? 2.1 : 1.01) - uv.x;
    float v = abs(fract(uv.y*1.25)-.5)*.8;
    float diamond = abs(u-.296)+v*.64;
    float thread = abs(abs(u-.296)-.193);
    float inset = min(abs(u-.046),abs(u-.544));
    float braid = 1.-smoothstep(.011,.027,min(inset,min(abs(diamond-.151),thread*.53)));
    float grain=texture2D(grainMap,p.xz*1.34).r;
    float fleck=1.-smoothstep(.029,.064,diamond);
    vec2 star=vec2(uv.x,abs(fract((uv.y-.46)*.25)-.5)*4.);
    float ray = min(star.x,star.y)*3.8 + max(star.x,star.y);
    float silk = 1.-smoothstep(.018,.048,abs(ray-.51));
    float detail = smoothstep(.025,.152,gl_FragCoord.w);
    outgoingLight *= .78+.47*grain-.45*step(.1,u)*step(u,.48);
    outgoingLight += vec3(1.,.568,.183)*(.22+.42*beam)*(.74+.45*grain)
                    *(detail*(braid+.16*silk)+fleck+.18*(1.-detail)*exp(-17.*abs(u-.29)));
  }
  // Copper and flax threads stitched into the existing burgundy runner.
  if(p.y<.1 && p.x>8.42) {
    float u=abs(p.z);
    float v=abs(fract((p.x-8.5)*2.)-.5);
    float border=min(abs(u-.98),abs(u-1.185));
    float diamond=abs(abs(u-1.08)+v*.41-.069);
    float braid=1.-smoothstep(.008,.018,min(border,diamond));
    float weave=texture2D(grainMap,p.xz*1.44).r;
    outgoingLight*=.78+.41*weave;
    outgoingLight+=vec3(.39,.197,.063)*braid*(.71+beam);
  }
`

export function lightMarket(materials, site, low) {
  const sources = [],
    walls = []
  const power = { value: 1 }
  function add([x, y, z], strength, pane = false) {
    if (y < 6.2) sources.push({ x, y, z, power: strength, pane })
  }
  function build(lintels) {
    for (const b of lintels) {
      if (b.bottom > site.y + 0.1) continue
      walls.push({ x: b.x - site.x, z: b.z - site.z, w: b.w, d: b.d })
    }
    const lamps = atlas(low, sources, walls)
    const grainMap = erosion()
    const origin = new T.Vector3(site.x, site.y, site.z)
    const passes = {
      paving: wetStone,
      stone: '',
      door: '',
      wood: timber,
      cloth: low ? runner : runner + brocade,
      dial: '',
    }
    if (!low) passes.brass = brass
    for (const [name, detail] of Object.entries(passes)) {
      const m = materials[name]
      const previous = m.onBeforeCompile
      m.customProgramCacheKey = () => 'market-' + name
      m.onBeforeCompile = (shader, renderer) => {
        previous.call(m, shader, renderer)
        Object.assign(shader.uniforms, {
          lamps: { value: lamps },
          grainMap: { value: grainMap },
          marketOrigin: { value: origin },
          lampPower: power,
        })
        shader.vertexShader =
          'varying vec3 vLane;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvLane=position;',
          )
        shader.fragmentShader =
          `
          varying vec3 vLane;
          uniform vec3 marketOrigin;
          uniform sampler2D lamps, grainMap;
          uniform float lampPower;
        ` +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          ${lighting(name === 'brass')}
          ${detail}
          outgoingLight*=occlusion;
          #include <opaque_fragment>
        `,
          )
      }
    }
  }
  return {
    add,
    build,
    occlude(x, z, w, d) {
      walls.push({ x, z, w, d })
    },
    update(time, dusk) {
      power.value = 0.83 + 0.23 * dusk + 0.024 * Math.sin(time * 2.31)
    },
  }
}
