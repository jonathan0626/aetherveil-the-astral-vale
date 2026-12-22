import * as T from 'three'
import { prng } from './valley.js'

// A repeating field at independent scales from the stone courses. R holds
// depressions, G and B are fine local slopes for the reflected skyline.
export function erosion() {
  const random = prng(1975)
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  const heights = new Float32Array(size * size)
  const fade = (x) => x * x * (3 - 2 * x)
  for (let n = 4; n <= size; n *= 2) {
    const values = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const at = (i, j) => values[(i % n) + (j % n) * n]
    const strength = Math.pow(4 / n, 0.65)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          v = (y * n) / size,
          i = Math.floor(u),
          j = Math.floor(v)
        const f = fade(u - i),
          g = fade(v - j)
        const a = at(i, j) * (1 - f) + at(i + 1, j) * f
        const b = at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f
        heights[x + y * size] += strength * (a + (b - a) * g)
      }
  }
  const h = (x, y) => heights[(x & 255) + ((y & 255) << 8)]
  const byte = (x) => Math.min(255, Math.max(0, 127 + 255 * x))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = 4 * (x + y * size)
      pixels[i] = byte(0.78 * h(x, y))
      pixels[i + 1] = byte((h(x + 1, y) - h(x - 1, y)) * 3.4)
      pixels[i + 2] = byte((h(x, y + 1) - h(x, y - 1)) * 3.4)
      pixels[i + 3] = 255
    }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const common = `
  varying vec3 vStonePosition;
  uniform sampler2D erosionMap;
  float station(float z) {
    if (z>62.5) return z>83. ? 95. : 71.;
    return clamp(19.*floor((z+69.5)/19.)-60.,-60.,54.);
  }
  const vec3 fire=vec3(1.,.425,.127);
`

// Direct and reflected light from the closest pair of lanterns. Intersect
// the reflected view ray with the height of the lanterns, broadening the
// lobe over rough or broken slate. No additional render pass is required.
const reflection = `
  vec3 worldN = inverseTransformDirection(normal, viewMatrix);
  vec3 eye = normalize(cameraPosition - vStonePosition);
  vec3 flatN = vec3(0.,1.,p.y<54. ? .026 : 0.);
  vec3 dampN = normalize(mix(worldN,flatN,.7) + vec3(roughSlope.x,0.,roughSlope.y));
  vec3 ray = reflect(-eye,dampN);
  float zenith=max(.09,ray.y);
  vec2 hit = p+ray.xz*((p.y<54. ? 2.32:3.18)/zenith);
  vec2 delta = vec2(abs(hit.x)-4.34,(hit.y-station(hit.y))*.45);
  float spread=.37+roughnessFactor*1.67;
  float streak=exp(-dot(delta,delta)/(spread*spread));
  float grazing=pow(1.-clamp(dot(eye,flatN),0.,1.),2.);
  float reflectance=(.07+.73*wet)*(.04+grazing);
  vec3 sky=mix(vec3(.20,.32,.51),vec3(.095,.125,.245),zenith);
  sky *= .42+.58*smoothstep(.12,.35,zenith);
  float railing=smoothstep(3.4,5.6,abs(hit.x));
  outgoingLight+=reflectance*(sky*(1.-.73*railing) + fire*streak*1.83);
  vec2 d=vec2(abs(p.x)-4.34,p.y-station(p.y));
  float pool = exp(-.214*dot(d,d));
  outgoingLight+=fire*pool*(.10+diffuseColor.rgb*.93);
  outgoingLight*=mix(.57,1.,smoothstep(.37,.98,length(d)));
`

export function weather(material, map, finish) {
  material.customProgramCacheKey = () => finish
  material.onBeforeCompile = (shader) => {
    shader.uniforms.erosionMap = { value: map }
    shader.vertexShader =
      'varying vec3 vStonePosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vStonePosition=(modelMatrix*vec4(transformed,1.)).xyz;
      `,
      )
    shader.fragmentShader = common + shader.fragmentShader
    if (finish === 'road' || finish === 'rose') {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        vec2 p=vStonePosition.xz;
        vec3 coarse=texture2D(erosionMap,mat2(.153,.032,-.061,.209)*p).rgb;
        vec3 chip=texture2D(erosionMap,p*vec2(.54,1.71)).rgb;
        float lowPoint=coarse.r*.72+chip.r*.28;
        float wet=.20+.74*smoothstep(.515,.64,lowPoint);
        float stone=smoothstep(.019,.088,diffuseColor.r);
        wet*=.34+.66*stone;
        roughnessFactor=clamp(roughnessFactor+.21*chip.r-.61*wet,.16,.86);
        vec2 roughSlope=(chip.gb-.5)*(.128-.061*wet)+(coarse.gb-.5)*.087;
        diffuseColor.rgb*=(1.-.28*wet)*(.81+.33*chip.r);
      `,
        )
        .replace('#include <opaque_fragment>', reflection + '\n#include <opaque_fragment>')
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 pos=vStonePosition;
        float z=station(pos.z);
        vec3 toGlow=vec3(sign(pos.x)*4.34,max(5.,8.-(z+60.)/38.)+(z>54.?3.18:2.32),z)-pos;
        float d2=max(dot(toGlow,toGlow),.11);
        float facing=dot(inverseTransformDirection(normal,viewMatrix),normalize(toGlow));
        float stain=texture2D(erosionMap,(pos.xz+pos.y*vec2(.27,1.))*.72).r;
        float power=(.43+max(0.,facing))*exp(-.174*d2);
        outgoingLight=outgoingLight*(.71+.46*stain) + fire*power*(.089+diffuseColor.rgb*.92);
        #include <opaque_fragment>
      `,
      )
    }
  }
  return material
}
