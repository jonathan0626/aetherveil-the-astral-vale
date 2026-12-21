import * as T from 'three'

const pi = Math.PI,
  mid = 2.03

// Paint the view *through* the glass once. The corridor recedes to a sunlit
// lancet; bookcases, brass rails and stair treads meet at the same horizon.
function paintLibrary(c, w, h) {
  c.translate(w / 2, h / 2)
  c.scale(w / 2, h / 2)
  function shape(points, color) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function arch(x, y, top, color, line) {
    c.beginPath()
    c.moveTo(-x, y)
    c.lineTo(-x, top + x * 0.7)
    c.quadraticCurveTo(-x, top + x * 0.24, 0, top)
    c.quadraticCurveTo(x, top + x * 0.24, x, top + x * 0.7)
    c.lineTo(x, y)
    if (line) {
      c.lineWidth = line
      c.strokeStyle = color
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  c.fillStyle = '#09183d'
  c.fillRect(-1, -1, 2, 2)
  const halo = c.createRadialGradient(0, 0, 0, 0, 0, 0.82)
  for (const [r, col] of [
    [0, '#ffe7a8'],
    [0.24, '#efa961'],
    [0.5, '#593d5e'],
    [1, '#0d2053'],
  ])
    halo.addColorStop(r, col)
  c.fillStyle = halo
  c.fillRect(-1, -1, 2, 2)
  arch(0.126, 0.09, -0.28, '#fff5c6')
  arch(0.141, 0.09, -0.3, '#914951', 0.018)
  c.fillStyle = '#cc8652'
  for (const x of [-0.052, 0.052]) c.fillRect(x - 0.007, -0.219, 0.014, 0.32)
  c.fillRect(-0.125, -0.075, 0.25, 0.015)
  const bindings = ['#a05050', '#419493', '#c58843', '#3b5182', '#793955', '#75869a']
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    for (let i = 0; i < 20; i++) {
      const x = 0.16 * Math.pow(1.09, i),
        b = x * 1.087
      shape(
        [
          [x, -0.9 * x],
          [b, -0.9 * b],
          [b, 0.74 * b],
          [x, 0.74 * x],
        ],
        '#241a37',
      )
      for (let j = 0; j < 4; j++) {
        const y = 0.67 - 0.388 * j,
          t = y - 0.24 - 0.076 * Math.sin(2.4 * i + j)
        shape(
          [
            [x, t * x],
            [b, t * b],
            [b, y * b],
            [x, y * x],
          ],
          bindings[(i * 5 + j * 2) % 6],
        )
        shape(
          [
            [x, y * x],
            [b, y * b],
            [b, (y + 0.034) * b],
            [x, (y + 0.034) * x],
          ],
          '#e5a855',
        )
      }
    }
    c.restore()
  }
  for (const r of [0.18, 0.29, 0.45, 0.69]) {
    arch(r, 0.76 * r, -1.44 * r, '#102347', 0.12 * r)
    arch(r, 0.76 * r, -1.44 * r, '#dfad5c', 0.032 * r)
    for (const s of [-1, 1]) {
      c.fillStyle = '#ffee92'
      c.fillRect(s * r - 0.032 * r, -0.57 * r, 0.064 * r, 0.23 * r)
    }
  }
  shape(
    [
      [-0.15, 0.1],
      [0.15, 0.1],
      [1, 1],
      [-1, 1],
    ],
    '#164369',
  )
  for (let i = 0; i < 9; i++) {
    const x = 0.136 * Math.pow(1.24, i),
      y = x - 0.025
    shape(
      [
        [-x, y],
        [x, y],
        [x * 1.16, y + 0.16 * x],
        [-x * 1.16, y + 0.16 * x],
      ],
      i < 3 ? '#ffe4a3' : '#66c7ce',
    )
  }
}

// The aperture, moving filaments, stardust and reflection on the plinth
// share a single small draw. No postprocessing or second scene render.
const vertexShader = `
 varying vec2 v;
 varying float floorLight;
 void main(){
  v=uv;
  floorLight=normal.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const fragmentShader = `
 varying vec2 v;
 varying float floorLight;
 uniform sampler2D aisle;
 uniform float time,night,spell;
 void main(){
  float r=length(v);
  float t=time*.72+spell*1.8;
  float breath=.84+.16*sin(time*1.62);
  vec3 mint=vec3(.12,1.,.89), azure=vec3(.02,.30,1.);
  if(floorLight>.5){
   float rim=1.-smoothstep(.0,.028,abs(r-.89));
   float light=(1.-smoothstep(.25,1.,r))*(.7+.22*cos(20.*r+t*2.));
   gl_FragColor=vec4(mix(azure,mint,light+rim),(.23+.28*night+.38*spell)*(light+rim));
  }else{
   float a=atan(v.y,v.x+.00001);
   float phase=3.*a+t*2.+13.*r+.57*sin(4.*a-t);
   float band=r+.053*cos(phase)+.035*sin(2.*a-1.2*t);
   float veil=smoothstep(.47,.86,band);
   float mist=pow(max(0.,1.-abs(band-.87)*3.8),2.);
   float arc=pow(.5+.5*sin(phase),6.);
   float thread=1.-smoothstep(.0,.028,abs(band-.89));
   vec2 q=v*(1.08-.32*spell)+vec2(v.y,-v.x)*(.095*veil+.012*sin(phase));
   vec3 stacks=texture2D(aisle,.5+.5*q).rgb;
   vec3 sky=mix(vec3(.005,.028,.20),azure,arc*.5+mist*.36);
   vec3 color=mix(stacks,sky,veil);
   color+=mint*(mist*(.27+arc*.94)+thread*.88)*breath;
   color+=vec3(.47,1.,1.)*(1.-smoothstep(.0,.065,abs(r-.992)));
   // Staggered polar cells carry pinpoint stars toward the vanishing point.
   vec2 cell=vec2(a*3.8197186+t+2.3*r,r*7.+t*.83);
   cell.y+=fract(sin(mod(floor(cell.x),24.)*13.67)*91.53);
   vec2 star=abs(fract(cell)-.5);
   float spark=1.-smoothstep(.01,.19,star.x+star.y*.62);
   spark*=smoothstep(.31,.65,r)*(.6+.4*cos(71.*r+time*2.));
   color+=spark*vec3(1.6,1.35,.70);
   color+=spell*vec3(.33,.75,.72)*(1.-smoothstep(.0,1.,r));
   float alpha=1.-smoothstep(1.,1.055,r);
   float haze=(1.-smoothstep(1.04,1.35,r))*(.15+.21*night+.26*spell);
   gl_FragColor=vec4(mix(azure,color,alpha),max(alpha,haze));
  }
  #include <colorspace_fragment>
 }`

export function buildLibraryGate({ root, site, add, block, drum, m, gem, pearl, optic, canvas }) {
  const { ink, brass, dark, edge, paper } = m
  // Reuse the site's hardware batches, including the two halves of the open
  // folio crowning the gate. Everything stays within its flight obstacle.
  for (const [r, y, h, ma] of [
    [1.42, 0.066, 0.132, edge],
    [1.34, 0.143, 0.037, brass],
    [1.27, 0.19, 0.062, dark],
  ])
    drum(0, y, 0, r, h, ma)
  const hoop = new T.TorusGeometry(1, 0.06, 5, 40)
  function rim(x, y, z, d, ma) {
    add(hoop, ma, [0, mid, z], null, [x, y, d])
  }
  rim(1.17, 1.73, -0.045, 2.72, ink)
  rim(1.26, 1.837, 0.012, 1.22, brass)
  rim(1.165, 1.74, 0.062, 1.42, dark)
  rim(1.076, 1.626, 0.035, 1.66, brass)
  rim(1.021, 1.556, 0.038, 1.04, pearl)
  for (let i = 0; i < 48; i++) {
    const a = (i * pi) / 24,
      x = Math.sin(a),
      y = Math.cos(a)
    const at = (z) => [1.167 * x, mid + 1.749 * y, z]
    if (i % 6 === 0) {
      add(gem, brass, at(0.149), [0, 0, -a], [0.123, 0.236, 0.091])
      add(gem, pearl, at(0.219), [0, 0, -a], [0.058, 0.128, 0.051])
    } else
      block(at(0.145), [0.028, i % 3 ? 0.064 : 0.125, 0.033], i % 3 ? brass : paper, [0, 0, -a])
  }
  for (const s of [-1, 1]) {
    const x = s * 1.174
    drum(x, 0.41, 0, 0.231, 0.552, edge)
    drum(x, 1.17, 0, 0.146, 1.1, ink)
    for (const y of [0.44, 0.66, 1.54, 1.7]) drum(x, y, 0, 0.19, 0.074, brass)
    add(gem, optic, [x, 1.113, 0.16], null, [0.086, 0.313, 0.075])
    for (const [y, z, ma] of [
      [3.922, 0.104, brass],
      [3.97, 0.146, ink],
      [4.021, 0.18, paper],
    ]) {
      block([s * 0.205, y, z], [0.431, 0.294, 0.055], ma, [0, 0, s * 0.29])
    }
  }
  add(gem, brass, [0, 4.25, 0], null, [0.142, 0.302, 0.1])
  add(gem, pearl, [0, 4.25, 0.075], null, [0.089, 0.19, 0.052])
  const aisle = canvas(256, 384, paintLibrary)
  const uniforms = {
    aisle: { value: aisle },
    time: { value: 0 },
    night: { value: 0 },
    spell: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  material.addEventListener('dispose', () => aisle.dispose())
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -1.41,
        mid - 2.07,
        0.072,
        1.41,
        mid - 2.07,
        0.072,
        1.41,
        mid + 2.07,
        0.072,
        -1.41,
        mid + 2.07,
        0.072,
        -1.21,
        0.225,
        1.21,
        1.21,
        0.225,
        1.21,
        1.21,
        0.225,
        -1.21,
        -1.21,
        0.225,
        -1.21,
      ],
      3,
    ),
  )
  g.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      [-1.37, -1.32, 1.37, -1.32, 1.37, 1.32, -1.37, 1.32, -1, -1, 1, -1, 1, 1, -1, 1],
      2,
    ),
  )
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  g.computeVertexNormals()
  const portal = new T.Mesh(g, material)
  portal.name = 'Library gate / astral passage'
  portal.position.set(site.x, 0, site.z)
  portal.rotation.y = site.face
  root.add(portal)
  return {
    update(t, u, step) {
      uniforms.time.value = t
      uniforms.spell.value = step ? u : 0
    },
    setNight(n) {
      uniforms.night.value = n
    },
  }
}
