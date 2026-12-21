import * as T from 'three'
const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math

// A longitudinal mesh: the paired fins, fork, barbels and eyes share the
// same spine as the body, so nothing comes apart when the tail flexes.
function brocade(golden, low) {
  const xyz = [],
    colors = [],
    indices = []
  const ivory = new T.Color('#fff6de'),
    rouge = new T.Color(golden ? '#ffb027' : '#ef441c')
  const ink = new T.Color('#172840'),
    gold = new T.Color('#ffd474'),
    white = new T.Color('#ffffff')
  function point(x, y, z, c, intensity = 1) {
    xyz.push(x, y, z)
    colors.push(c.r * intensity, c.g * intensity, c.b * intensity)
  }
  function sheet(nx, ny, fn) {
    // Preserve every fin and tail shape while lowering tessellation at phone size.
    const scale = low ? 0.41 : 0.65
    nx = Math.max(3, Math.ceil(nx * scale))
    ny = Math.max(3, Math.ceil(ny * scale))
    const start = xyz.length / 3
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= ny; j++) {
        fn(i / nx, j / ny, i, j)
        if (i && j) {
          const a = start + i * (ny + 1) + j
          indices.push(a - ny - 2, a - 1, a, a - ny - 2, a, a - ny - 1)
        }
      }
  }
  // Broad forehead, rounded gills, a full belly tapering to the peduncle.
  const shape = (t) =>
    0.196 * Math.pow(Math.max(0, sin(pi * t)), 0.53) * (1.24 - 0.86 * t) + 0.042 * t
  sheet(39, 26, (t, u, i, j) => {
    const a = tau * u,
      x = 0.58 - 1.08 * t,
      r = shape(t),
      y = cos(a),
      z = sin(a)
    const scallop = 0.065 * sin(t * 51 + a * 3) + 0.037 * cos(12 * a)
    const blotch = (cx, w, cz, d) => ((t - cx) / w) ** 2 + ((z - cz) / d) ** 2 + scallop < 1
    const red =
      blotch(0.16, 0.104, 0, 0.8) ||
      blotch(0.434, 0.129, 0.28, 1.08) ||
      blotch(0.73, 0.126, -0.31, 1.05)
    const black =
      blotch(0.308, 0.05, -0.6, 0.48) ||
      blotch(0.572, 0.072, 0.52, 0.52) ||
      blotch(0.87, 0.048, -0.24, 0.46)
    const c = y < -0.34 ? ivory : black ? ink : red ? rouge : ivory
    const sheen = 0.93 + 0.11 * y + 0.08 * sin(i * 2.4 + (j % 2) * pi) * sin(8 * a)
    point(x, y * r * 0.94, z * r, c, sheen)
  })
  for (const s of [-1, 1]) {
    // Rounded, swept pectorals with fine rays, then a pair of ventral fins.
    for (const back of [false, true])
      sheet(10, 10, (t, u, i, j) => {
        const k = back ? 0.62 : 1,
          bell = sin(pi * t) ** 0.72
        point(
          (back ? -0.081 : 0.288) - k * (t * 0.397 + bell * (u - 0.5) * 0.274),
          0.013 - k * (0.04 + 0.08 * t - 0.042 * bell * sin(u * pi)),
          s * ((back ? 0.064 : 0.106) + k * (0.283 * t + 0.113 * bell * (1 - u))),
          t < 0.4 ? rouge : ivory,
          0.94 + (j % 3 === 0 ? 0.18 : 0) - 0.2 * t,
        )
      })
    // Flowing split silk tail with a gold leading edge.
    sheet(18, 12, (t, u, i, j) => {
      const d = t * (0.233 + 0.218 * u)
      point(
        -0.449 - d,
        0.035 * sin(pi * t) + s * d * (0.04 + u * 0.275),
        s * (0.027 * (1 - t) + d * (0.16 + u * 0.39) + sin(t * pi) * 0.088 * u),
        u > 0.92 ? gold : t < 0.48 ? rouge : ivory,
        0.81 + 0.2 * cos(j * 2) + 0.21 * t,
      )
    })
    for (const [x, y, z, size, col] of [
      [0.421, 0.047, 0.147, 0.047, gold],
      [0.428, 0.052, 0.157, 0.037, ink],
      [0.441, 0.071, 0.177, 0.012, white],
    ]) {
      sheet(6, 10, (t, u) =>
        point(
          x + size * sin(pi * t) * cos(tau * u),
          y + size * cos(pi * t),
          s * (z + size * sin(pi * t) * sin(tau * u)),
          col,
        ),
      )
    }
    sheet(8, 3, (t, u) =>
      point(
        0.52 + 0.052 * sin(pi * t),
        -0.021 - 0.078 * t + 0.01 * cos(tau * u),
        s * (0.06 + 0.134 * t + 0.009 * sin(tau * u)),
        gold,
      ),
    )
  }
  sheet(16, 6, (t, u) =>
    point(
      0.227 - 0.51 * t - 0.116 * u,
      shape(0.33 + 0.51 * t) * 0.83 + 0.116 * sin(pi * t) * u,
      0.011 * sin(3 * pi * t),
      u > 0.72 ? ivory : rouge,
    ),
  )
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.28
  return g
}

const swimVertex = `
 uniform float beat;
 varying vec3 tint;
 void main(){
  vec3 p=position;
  float bend=1.-smoothstep(-.95,.28,p.x);
  p.z+=sin(beat+3.8*p.x)*(.022+.215*bend*bend);
  p.y+=cos(beat+2.*p.x)*(.01+.032*bend);
  float light=.68+.42*abs(normal.y)+.12*normal.x;
  tint=color*light;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const swimFragment = `
 varying vec3 tint;
 void main(){
  gl_FragColor=vec4(tint,1.);
  #include <colorspace_fragment>
 }`

// One small, opaque pass for the lake bed, moving caustics, reflected
// glints, and rings at the actual take-off and landing positions.
const waterFragment = `
 varying vec2 v;
 uniform float time,night;
 uniform vec3 ripple;
 uniform vec2 fishA,fishB;
 float wave(vec2 p,float t){
  return sin(p.x*7.+sin(6.*p.y+t))+cos(9.*p.y+2.*cos(4.*p.x-t*.8));
 }
 void main(){
  float r=length(v),t=time*.76;
  vec2 p=v+vec2(.041*wave(v,t),.037*wave(v.yx,t+.7));
  float w=wave(p,t)+.45*wave(p*1.4,t+.7);
  vec3 deep=mix(vec3(.012,.165,.191),vec3(.006,.045,.124),night);
  vec3 shallows=mix(vec3(.135,.615,.495),vec3(.02,.31,.35),night);
  vec3 c=mix(deep,shallows,.05+.76*smoothstep(.42,2.12,r+w*.064));
  c+=vec3(.06,.23,.23)*(.1+.23*pow(max(0.,1.-abs(w*.59)),5.)+.06*w);
  c+=vec3(.42,.77,.72)*smoothstep(2.55,2.88,w);
  c*=1.-.46*smoothstep(1.83,2.05,r);
  float d=length(p-ripple.xy);
  float a=ripple.z;
  float ring=1.-smoothstep(.006,.041,abs(d-a*1.33));
  ring+=.38*(1.-smoothstep(.008,.028,abs(d-a*.96)));
  c+=vec3(1.,.78,.38)*ring*max(0.,1.-a);
  vec2 q=p-fishA;
  c*=1.-.31*exp(-6.*dot(q,q))-.20*exp(-15.*dot(p-fishB,p-fishB));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`

export function buildStarLake({ root, add, m, material, site, low }) {
  const { x, z } = site
  const plane = new T.CircleGeometry(2.04, 88).rotateX(-pi / 2)
  const u = {
    time: { value: 0 },
    night: { value: 0 },
    ripple: { value: new T.Vector3(0, 0, 2) },
    fishA: { value: new T.Vector2() },
    fishB: { value: new T.Vector2() },
  }
  const water = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: waterFragment,
    }),
  )
  water.name = 'Star lake / caustics'
  water.position.set(x, 0.178, z)
  root.add(water)
  const cylinder = new T.CylinderGeometry(1, 1, 1, low ? 32 : 56)
  const pebble = new T.DodecahedronGeometry(1, 0)
  const leaf = new T.SphereGeometry(1, low ? 5 : 6, low ? 3 : 4)
  const glow = material('#ffe9a6', 0.54, { emissive: '#ffb345', emissiveIntensity: 0.93 })
  const pink = material('#ffbfc9', 0.65, { emissive: '#e36091', emissiveIntensity: 0.39 })
  // An inlaid rim breaks into two asymmetric, mossy banks.
  for (const [y, r, h, ma] of [
    [0.058, 2.169, 0.112, m.dark],
    [0.121, 2.158, 0.032, m.brass],
    [0.147, 2.116, 0.036, m.edge],
  ]) {
    add(cylinder, ma, [0, y, 0], null, [r, h, r])
  }
  for (const [r, y, ma] of [
    [2.052, 0.187, m.brass],
    [2.129, 0.161, m.paper],
  ]) {
    add(new T.TorusGeometry(r, 0.023, low ? 3 : 4, low ? 32 : 56), ma, [0, y, 0], [pi / 2, 0, 0])
  }
  for (const [start, end, n] of [
    [-0.45, 1.35, 10],
    [2.03, 3.38, 8],
    [4.33, 4.84, 4],
  ]) {
    for (let j = 0; j < n; j++) {
      const a = start + ((j + 0.5) * (end - start)) / n,
        r = 2.032 + 0.05 * sin(37 * a)
      const h = 0.14 + 0.23 * sin((pi * j) / n) ** 2 + 0.08 * cos(47 * a)
      const ax = cos(a) * r,
        az = sin(a) * r
      add(
        pebble,
        [m.edge, m.paper, m.dark, m.edge][j % 4],
        [ax, 0.165, az],
        [0.14, -a, 0.16, 'YXZ'],
        [0.155 + h * 0.29, h, 0.18 + 0.082 * sin(a * 5) ** 2],
      )
      if (j % 2) continue
      add(leaf, m.leaf, [ax * 0.95, 0.223, az * 0.95], null, [0.19, 0.115, 0.226])
      for (let k = 0; k < 5; k++) {
        const b = k * 2.4 + a
        const y = 0.21 + 0.17 * sin(b) ** 2
        add(
          leaf,
          [m.leaf2, m.leaf3, m.leaf][k % 3],
          [ax + 0.11 * cos(b), 0.218 + y * 0.58, az + 0.11 * sin(b)],
          [0, -b, -0.5 - 0.42 * sin(k * 14) ** 2, 'YXZ'],
          [0.061, y, 0.078],
        )
      }
      if (j % 4 === 0) {
        add(leaf, m.dark, [ax, 0.49, az], null, [0.022, 0.35, 0.022])
        add(leaf, glow, [ax, 0.83, az], null, [0.053, 0.095, 0.053])
      }
    }
  }
  const pad = new T.CircleGeometry(1, 24, 0.17, tau - 0.36).rotateX(-pi / 2)
  for (const [a, r, size, bloom] of [
    [0.81, 1.53, 0.286, 1],
    [1.15, 1.62, 0.184, 0],
    [0.52, 1.74, 0.135, 0],
    [2.56, 1.49, 0.253, 1],
    [2.86, 1.68, 0.186, 0],
    [4.56, 1.64, 0.217, 1],
    [4.83, 1.57, 0.119, 0],
  ]) {
    const cx = cos(a) * r,
      cz = sin(a) * r
    add(pad, bloom ? m.leaf : m.leaf2, [cx, 0.204, cz], [0, a * 5, 0], [size, 1, size * 0.9])
    if (!bloom) continue
    for (let k = 0; k < 13; k++) {
      const b = k * 2.4,
        d = k < 7 ? 0.12 : 0.071
      add(
        leaf,
        k < 7 ? pink : m.cream,
        [cx + d * cos(b), k < 7 ? 0.249 : 0.292, cz + d * sin(b)],
        [0, -b, k < 7 ? -0.48 : -0.94, 'YXZ'],
        [0.058, 0.124, 0.045],
      )
    }
    add(leaf, glow, [cx, 0.338, cz], null, [0.062, 0.068, 0.062])
  }
  function koi(second) {
    const fish = new T.Mesh(
      brocade(second, low),
      new T.ShaderMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        uniforms: { beat: { value: 0 } },
        vertexShader: swimVertex,
        fragmentShader: swimFragment,
      }),
    )
    fish.name = second ? 'Koi / sunrise' : 'Koi / stardust'
    fish.scale.setScalar(second ? 0.54 : 0.91)
    root.add(fish)
    const shadow = second ? u.fishB.value : u.fishA.value
    let angle = second ? pi : 0,
      beat = 0,
      above = false
    return (dt, active, age) => {
      const f = active && !second ? Math.min(1, Math.max(0, (age - 0.42) / 1.53)) : 0
      const arc = sin(pi * f),
        jump = arc ** 1.32
      angle += dt * (second ? 0.72 : 0.57 + 0.97 * arc)
      beat += dt * ((second ? 4.6 : 3.56) + 4.26 * arc)
      const r = second ? 0.485 : 1.047
      const dx = r * sin(angle),
        dz = r * cos(angle)
      fish.position.set(x + dx, 0.215 + 1.31 * jump, z + dz)
      fish.rotation.set(
        0.14 * sin(beat * 0.56),
        angle + 0.075 * sin(beat),
        1.04 * sin(2 * pi * f),
        'YXZ',
      )
      fish.material.uniforms.beat.value = beat
      shadow.set(dx, dz)
      if (!second && above !== jump > 0.036) {
        above = jump > 0.036
        u.ripple.value.set(dx, dz, 0)
      }
    }
  }
  const main = koi(false),
    young = koi(true)
  main(0, false, 0)
  young(0, false, 0)
  return {
    setNight(n) {
      u.night.value = n
    },
    update(t, pulse, dt, age) {
      if (!dt) return
      u.time.value = t
      u.ripple.value.z = Math.min(2, u.ripple.value.z + dt * 0.81)
      main(dt, pulse > 0, age)
      young(dt, false, age)
    },
  }
}
