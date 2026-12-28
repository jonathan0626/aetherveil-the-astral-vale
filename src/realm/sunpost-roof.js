import * as T from 'three'

// Each hip is cut from a shared profile. The upswept corners have the
// same elevation on the long and short faces, including the copper fascia.
export function canopy(low, copper, { box, span, shell, gilt }, y, width, depth, rise, ridge) {
  const center = -2
  const lift = rise * 0.29
  const vertices = [],
    indices = [],
    uv = []
  const rows = low ? 5 : 8
  const half = low ? 5 : 9
  const scale = Math.min(width / 6, 1)
  const gold = 0xe3a94c
  const edge = 0x235259
  // The fascia follows each curved eave as two continuous ribbons. They
  // keep the gold silhouette without thousands of hidden end caps.
  const bands = [
    { bottom: -0.21, top: -0.13, color: gold, vertices: [] },
    { bottom: -0.13, top: 0.063, color: edge, vertices: [] },
  ]
  function course(face, u, v) {
    const f = 1 - v,
      a = f * width + ridge * v,
      b = f * depth
    const sign = face < 2 ? 1 : -1
    const h = y + rise * v * (0.3 + 0.7 * v) + lift * (Math.abs(u) * f) ** 3
    return face % 2 ? [a * sign, h, center - u * b * sign] : [u * a * sign, h, center + b * sign]
  }
  for (let face = 0; face < 4; face++) {
    const end = course(face, 1, 0)
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      for (let i = -half; i <= half; i++) {
        const u = i / half
        const p = course(face, u, v)
        const k = vertices.length / 3
        vertices.push(...p)
        // Courses narrow as they climb, but the battens remain parallel.
        uv.push((face % 2 ? p[2] : p[0]) * 2.65, v * depth * 2.5)
        if (i > -half && j > 0) {
          indices.push(k - 2 * half - 2, k - 2 * half - 1, k)
          if (j < rows || (ridge && !(face % 2))) indices.push(k - 2 * half - 2, k, k - 1)
        }
        if (!j && i > -half) {
          const q = course(face, (i - 1) / half, v)
          for (const b of bands) {
            const move = ([x, h, z], d) => [x, h + scale * d, z]
            const a = move(q, b.bottom),
              c = move(p, b.top)
            b.vertices.push(...a, ...move(p, b.bottom), ...c, ...a, ...c, ...move(q, b.top))
          }
        }
      }
      if (j > 0) {
        const cap = ([x, h, z]) => [x, h + 0.087 * scale, z]
        span(
          shell,
          gold,
          cap(course(face, 1, v - 1 / rows)),
          cap(course(face, 1, v)),
          0.156 * scale,
        )
      }
    }
    const [x, h, z] = end
    const tip = [x * 1.039, h + 0.72 * scale, center + (z - center) * 1.039]
    span(shell, gold, end, tip, 0.12 * scale)
    box(gilt, 0xffdb7a, ...tip, 0.16 * scale, 0.54 * scale, 0.14 * scale, Math.sign(x) * -0.41)
  }
  if (ridge) box(shell, gold, 0, y + rise, center, ridge * 2 + 0.36, 0.18, 0.22)
  for (const band of bands) {
    const fascia = new T.BufferGeometry()
    fascia.setAttribute('position', new T.Float32BufferAttribute(band.vertices, 3))
    fascia.computeVertexNormals()
    shell.push({ g: fascia, color: new T.Color(band.color) })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  copper.push({ g })
}

// Painted rolls, drip edges and weathering use one shared roof mesh.
// Derivative filtering dissolves the standing seams before they shimmer.
export function verdigris(texture) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.patina = { value: texture }
    shader.vertexShader =
      'varying vec2 roofing;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroofing=uv;')
    shader.fragmentShader =
      'varying vec2 roofing; uniform sampler2D patina;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 fw = fwidth(roofing);
        vec2 fade = 1. - smoothstep(vec2(.08),vec2(.46),fw);
        vec2 f=fract(roofing);
        float roll = sin(6.283*(f.x+.055));
        float seam = (1.-smoothstep(.045,.067+fw.x,abs(f.x-.18))) * fade.x;
        float lip = (1.-smoothstep(.01,.051+fw.y,abs(f.y-.3))) * fade.y;
        vec2 fleck = texture2D(patina,roofing*.027).rg;
        float tint = clamp(.16+.63*fleck.x+.19*(fleck.y-.5),0.,1.);
        vec3 tile = mix(vec3(.011,.044,.083),vec3(.084,.365,.38),tint);
        float light = .89 + roll*.19*fade.x + .39*seam - .25*lip;
        outgoingLight = tile*(outgoingLight+.15)*light;
        #include <opaque_fragment>
      `,
      )
  }
  return m
}
