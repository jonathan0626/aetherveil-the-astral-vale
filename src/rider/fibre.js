import * as T from 'three'

// Lay fur directly on the curved scalp, ears and tail. Sampling by triangle
// area keeps the roots evenly distributed around the tapered parts. Blades
// share their base's interpolated normal to avoid hard facets in silhouette.
export function groom(shape, batch, tint, length) {
  const { position, normal } = shape.attributes
  const { pos, norm, rgb, indices } = batch
  const p = new T.Vector3(),
    q = p.clone(),
    r = p.clone(),
    n = p.clone()
  const a = p.clone(),
    b = p.clone(),
    c = p.clone(),
    side = p.clone()
  const root = p.clone(),
    dir = p.clone()
  const color = new T.Color(tint)
  let state = position.count + 3981
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const tip = p.clone()
  const line = (along, across, shade) => {
    indices.push(pos.length / 3)
    tip.copy(root).addScaledVector(dir, along).addScaledVector(side, across)
    pos.push(tip.x, tip.y, tip.z)
    norm.push(n.x, n.y, n.z)
    rgb.push(color.r * shade, color.g * shade, color.b * shade)
  }
  for (let i = 0; i < shape.index.count; i += 3) {
    const [u, v, w] = shape.index.array.subarray(i, i + 3)
    p.fromBufferAttribute(position, u)
    q.fromBufferAttribute(position, v)
    r.fromBufferAttribute(position, w)
    const count = Math.floor(
      side.subVectors(q, p).cross(dir.subVectors(r, p)).length() * 1150 + random(),
    )
    if (!count) continue
    a.fromBufferAttribute(normal, u)
    b.fromBufferAttribute(normal, v)
    c.fromBufferAttribute(normal, w)
    for (let j = 0; j < count; j++) {
      const f = Math.sqrt(random()),
        g = random() * f
      root
        .copy(p)
        .multiplyScalar(1 - f)
        .addScaledVector(q, f - g)
        .addScaledVector(r, g)
      if (root.z > 0.25 && Math.abs(root.x) < 0.29 && root.y < 0.15 && root.y > -0.145) continue
      n.copy(a)
        .multiplyScalar(1 - f)
        .addScaledVector(b, f - g)
        .addScaledVector(c, g)
        .normalize()
      root.addScaledVector(n, -0.001)
      // The nap fans back from the muzzle and follows the curve of the tail.
      const wave = Math.sin(root.x * 27 + root.y * 12 - root.z * 16)
      if (root.z < -0.35) dir.set(-0.29, 0.28, -0.75)
      else
        dir.set(
          0.92 * root.x + 0.16 * wave + 0.24 * (random() - 0.5),
          root.y > 0.25 ? 0.71 : -0.63,
          -0.47 - 0.36 * random(),
        )
      dir.addScaledVector(n, 0.34 - dir.dot(n)).normalize()
      side.crossVectors(n, dir).normalize()
      const l = length * (0.68 + random() * 0.56 + 0.15 * wave)
      const dark = 0.65 + random() * 0.51 + 0.22 * wave
      line(0, 0.004, dark)
      line(0, -0.004, dark)
      line(l, 0, dark * 1.95)
    }
  }
}

// A little cloth sheen separates the dark layers even under a blue night sky.
// Thread relief is evaluated in object space, fading out before it can alias.
export function finishMaterial() {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: '#090b1e',
    side: T.DoubleSide,
  })
  material.customProgramCacheKey = () => 'rider-inlay'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float finishId; varying vec4 fabric;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfabric=vec4(position,finishId);',
      )
    shader.fragmentShader =
      `varying vec4 fabric;
       float nap(vec2 p) {
         vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));
         h+=dot(h,h.yxz+33.33);
         return fract((h.x+h.y)*h.z);
       }
      ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float brass=1.-step(.5,abs(fabric.w-1.));
        float leather=step(3.5,fabric.w);
        float roughnessFactor=.83-.57*brass-.32*leather;`,
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.57*brass;')
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 eye=normalize(vViewPosition);
      float edge=pow(1.-clamp(dot(normal,eye),0.,1.),2.8);
      vec2 fibre=vec2(fabric.x+.7*fabric.z, fabric.y-.36*fabric.z)*340.;
      float fade=1.-smoothstep(1.,4.,length(fwidth(fibre)));
      if (leather>.5){
        vec2 cell=fract(fibre*.36)-.5;
        float pores=smoothstep(0.,.24,dot(cell,cell));
        outgoingLight*=1.+fade*(pores-.48)*.29;
        outgoingLight+=vec3(.17,.095,.063)*edge;
      } else if(fabric.w>2.5){
        vec2 p=vec2(fabric.x+fabric.z*.36, fabric.y+.21*fabric.z);
        float spread=p.x*p.y*.8+.012*sin(19.*p.y+sin(16.*p.x));
        vec2 comb=vec2((p.x+spread)*486.,p.y*79.);
        vec2 cell=floor(comb);
        vec2 t=smoothstep(vec2(0.),vec2(1.),fract(comb));
        float tuft=mix(mix(nap(cell),nap(cell+vec2(1.,0.)),t.x),
          mix(nap(cell+vec2(0.,1.)),nap(cell+1.),t.x),t.y);
        outgoingLight*=1.+.52*(tuft-.5)*fade;
        outgoingLight+=(vec3(.12,.17,.29)+.17*diffuseColor.rgb)*edge;
      } else if(fabric.w>1.5){
        outgoingLight=diffuseColor.rgb*1.95;
      } else if (brass>.5){
        vec3 env=reflect(-eye,normal);
        float horizon=exp(-18.*abs(env.y-.26));
        float sheen=pow(max(0.,dot(env,normalize(vec3(.55,.39,.67)))),14.);
        outgoingLight+=(diffuseColor.rgb+.14)*(.07+edge*.32+
          vec3(.54,.71,.91)*horizon+.62*sheen);
      }else{
        float weave=sin(fibre.x+fibre.y)*sin(fibre.y-fibre.x);
        outgoingLight*=1.+.107*weave*fade;
        outgoingLight+=vec3(.16,.19,.35)*edge*.43;
      }
      #include <opaque_fragment>
    `,
        )
  }
  return material
}
