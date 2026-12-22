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
      if (root.z > 0.22 && root.y < 0.18) continue
      n.copy(a)
        .multiplyScalar(1 - f)
        .addScaledVector(b, f - g)
        .addScaledVector(c, g)
        .normalize()
      root.addScaledVector(n, -0.001)
      const up = root.y > 0.25 ? 1 : -1
      dir.set(0.68 * root.x + 0.28 * (random() - 0.5), 0.75 * up, -0.31 - 0.43 * random())
      dir.addScaledVector(n, 0.36 - dir.dot(n)).normalize()
      side.crossVectors(n, dir).normalize()
      const l = length * (0.4 + random() * 0.7)
      const dark = 0.8 + random() * 0.36
      line(0, 0.004, dark)
      line(0, -0.004, dark)
      line(l, 0, dark * 1.65)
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
      'varying vec4 fabric;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float brass=step(.5,fabric.w);
        float roughnessFactor=mix(.81,.26,brass);`,
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.46*brass;')
        .replace(
          '#include <opaque_fragment>',
          `
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.8);
      vec2 fibre=vec2(fabric.x+.7*fabric.z, fabric.y-.36*fabric.z)*340.;
      float fade=1.-smoothstep(1.,4.,length(fwidth(fibre)));
      if (fabric.w>1.5) {
        outgoingLight=diffuseColor.rgb*1.95;
      } else if (brass>.5){
        outgoingLight+=vec3(.88,.54,.21)*(.045+edge*.39+.3*pow(max(dot(normal,normalize(vec3(.34,.73,.6))),0.),16.));
      }else{
        float weave=sin(fibre.x+fibre.y)*sin(fibre.y-fibre.x);
        outgoingLight*=1.+.14*weave*fade;
        outgoingLight+=vec3(.16,.19,.35)*edge*.43;
      }
      #include <opaque_fragment>
    `,
        )
  }
  return material
}
