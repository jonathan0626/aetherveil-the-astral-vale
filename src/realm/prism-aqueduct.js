import * as T from 'three'
import { workshop } from './frontiers.js'
import { aqueduct } from './valley.js'
import { assembleStatic } from './static-batch.js'
import { arcade, millWheel } from './prism-arcade.js'
import { court } from './prism-court.js'
import { springSwifts } from './prism-swifts.js'
import { flowCount, sluices, springPosts } from './prism-springs.js'

// Share a single paired mesh between the passes. From the road, the
// turquoise teardrop identifies the trail and the gilded arrow gives its bearing.
export function springWaymarks(low) {
  const { form, stone, block, light, gem, column } = workshop(aqueduct, low)
  const brass = 0xe7b868, jade = 0x176461, slate = 0x23394a
  for (const [y, r, h, c] of [
    [0.08, 0.58, 0.8, slate], [0.46, 0.49, 0.19, 0xd9c9ad], [0.59, 0.4, 0.09, brass],
    [1.37, 0.28, 1.5, jade], [1.97, 0.34, 0.11, brass], [2.11, 0.4, 0.17, slate],
  ]) form(stone, column, c, 0, y, 0, r, h, r)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    form(stone, gem, brass, 0.28 * Math.sin(a), 1.29, 0.28 * Math.cos(a), 0.067, 0.59, 0.067)
  }
  const hoop = new T.TorusGeometry(0.53, 0.057, 5, low ? 18 : 30)
  form(stone, hoop, brass, 0, 2.74, 0, 1, 1, 1, 0, Math.PI / 2)
  form(stone, hoop, jade, 0, 2.74, 0, 0.88, 0.88, 0.83, 0, Math.PI / 2)
  for (const s of [-1, 1]) {
    form(stone, gem, brass, 0, 2.74, s * 0.53, 0.09, 0.085, 0.19)
    form(light, gem, 0xffe29e, 0, 2.74, s * 0.53, 0.096, 0.064, 0.092)
  }
  const drop = new T.LatheGeometry([[0,0], [0.19,0.08], [0.225,0.24], [0.14,0.43], [0,0.79]]
    .map(([r, y]) => new T.Vector2(r, y)), low ? 7 : 12)
  form(light, drop, aqueduct.hue, 0, 2.4, 0, 1)
  form(stone, gem, brass, 0, 3.36, 0, 0.12, 0.28, 0.12)
  form(stone, block, slate, 0, 1.65, 0.49, 0.185, 0.34, 1.88)
  form(light, block, 0xffcf75, 0, 1.65, 0.75, 0.2, 0.062, 1.42)
  for (const s of [-1, 1]) {
    form(stone, block, brass, 0, 1.65 + s * 0.17, 0.49, 0.205, 0.044, 1.87)
    form(stone, block, brass, 0, 1.65 + s * 0.18, 1.36, 0.22, 0.1, 0.61, s * 0.68)
  }
  const body = new T.Mesh(assembleStatic(stone), new T.MeshLambertMaterial({ vertexColors: true }))
  body.add(new T.Mesh(assembleStatic(light), new T.MeshBasicMaterial({ vertexColors: true })))
  const group = new T.Group(), solids = []
  group.name = 'Prism · Pass markers'
  for (const { x, y, z, yaw } of springPosts) {
    const post = body.clone()
    post.position.set(x, y, z)
    post.rotation.y = yaw
    group.add(post)
    solids.push({ x, z, r: 0.51, top: y + 3.6 })
    solids.push({ x: x + Math.sin(yaw), z: z + Math.cos(yaw), r: 0.44,
      bottom: y + 1.35, top: y + 1.99 })
  }
  function update(time, eye) {
    group.visible = eye.x < -610
    if (!group.visible) return
    for (const post of group.children) {
      const p = post.position
      post.visible = (eye.x - p.x) ** 2 + (eye.z - p.z) ** 2 < (low ? 104 : 146) ** 2
    }
  }
  return { group, solids, update }
}

// Face-space masonry with staggered joints, patina and a little reflected
// light from the pools. Reuse the terrain's grain tile and the scene lights.
function limestone(texture, twilight, power) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  if (!texture) return mat
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { mineral: { value: texture }, twilight, power })
    shader.vertexShader = 'varying vec3 localP, faceN;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n localP = position; faceN = normal;')
    shader.fragmentShader = `
      varying vec3 localP, faceN;
      uniform sampler2D mineral;
      uniform float twilight, power;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 p = localP;
      vec3 n = abs(faceN);
      vec2 uv = (n.y > max(n.x,n.z) ? p.xz : n.x > n.z ? p.zy : p.xy);
      float grit = texture2D(mineral, uv * .182).r;
      float patina = texture2D(mineral, uv * .051).g;
      vec2 tile = uv * vec2(.725,1.43);
      tile.x += floor(tile.y)*.5;
      vec2 cell = floor(tile);
      vec2 seam = abs(fract(tile)-.5);
      float d = .5-max(seam.x,seam.y);
      float w = max(fwidth(uv.x),fwidth(uv.y));
      float joint = (1.-smoothstep(.008,.021+w,d))*(1.-smoothstep(.012,.096,w));
      float block = fract(sin(dot(cell,vec2(12.63,61.39))) * 4319.);
      float pale = smoothstep(.17,.48,diffuseColor.g) * (1.-step(.35,diffuseColor.r-diffuseColor.b));
      vec3 toward = normalize(vViewPosition);
      float rim = pow(1.-max(0.,dot(normal,toward)),3.);
      float glint = exp(-.12*abs(p.y-1.0)-.32*abs(p.z+11.6));
      float mottled = smoothstep(.37,.73,patina) * (1.-smoothstep(.18,3.9,p.y));
      vec3 bounce = vec3(.04,.35,.37)*glint*(.27+.73*power);
      float falloff = 1./(1.+.22*abs(p.x)+.1*abs(p.z+13.));
      outgoingLight *= (.51+.47*grit+.39*patina)*(1.+pale*(.145*block-.32*joint));
      outgoingLight *= 1.-pale*(1.-n.y)*mottled*vec3(.49,.28,.34);
      outgoingLight += diffuseColor.rgb*(bounce+.095+twilight*.21+
        rim*.24+falloff*twilight*vec3(.42,.31,.19));
      if (n.y > .98 && abs(p.y-.034)<.001) {
        // Flagstone joints and contact shade at the three wheel stands.
        vec2 grout=abs(fract(p.xz/1.5+.5)-.5);
        float line=1.-smoothstep(.004,.014+w,min(grout.x,grout.y));
        vec2 pad=vec2(abs(p.x)-9.,p.z-4.);
        vec2 north=p.xz+vec2(0.,5.5);
        float r2=min(dot(pad,pad),dot(north,north));
        float occlusion=(1.-smoothstep(.21,3.4,r2))*.47+
          (1.-smoothstep(-9.38,-8.0,p.z))*.26;
        outgoingLight*=1.-occlusion-.2*line*(1.-smoothstep(.04,.32,w));
        outgoingLight+=vec3(.032,.13,.11)*power*(1.-smoothstep(1.6,3.1,r2));
      }
      #include <opaque_fragment>
    `)
  }
  return mat
}

// One batch for all three falls. The top bends over a lip, the ribbons
// separate on the way down, then gather into white water at pool level.
function cataracts(w, clock, flow) {
  const parts = []
  for (const v of sluices) {
    const x = Math.sign(v.x) * 10.4
    const h = x ? 12.07 : 18.68
    const geo = new T.PlaneGeometry(2.04, h - 0.94, 6, 24)
    const { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const t = 1 - uv.getY(i)
      const z = (x ? -12.13 : -12.58) + 0.95 * Math.sqrt(t)
      position.setXYZ(i, x + position.getX(i) * (1 + t * 0.18), h - (h - 0.94) * t * t, z)
    }
    geo.computeVertexNormals()
    w.form(parts, geo, v.tint, 0, 0, 0, 1)
  }
  const m = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false,
  })
  m.forceSinglePass = true
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { flow, clock })
    shader.vertexShader = `
      varying vec2 sheet;
      varying float strength;
      uniform vec3 flow;
      uniform float clock;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float cx = abs(position.x)<5. ? 0. : sign(position.x)*10.4;
      strength = cx<0. ? flow.x : cx>0. ? flow.z : flow.y;
      sheet = uv;
      transformed.x = cx+(position.x-cx)*strength;
      transformed.z += .075*sin(clock*3.7+uv.y*41.+position.x*8.)*(1.-uv.y);
    `)
    shader.fragmentShader = 'varying vec2 sheet; varying float strength; uniform float clock;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        float y = 1.-sheet.y;
        float x = sheet.x+.014*y*sin(13.*y-clock*5.);
        float run = 19.*y-clock*3.5;
        float fine = .5+.5*sin(38.*x + sin(9.*x+run)*1.9 + .35*sin(241.*x+run));
        float rip = pow(.5+.5*sin(17.*x-.45*sin(9.*x+run)+run),5.);
        float froth = smoothstep(.93,1.,y) + .4*(1.-smoothstep(0.,.045,y));
        float glare = clamp(fine*.23 + rip*.31 + froth,0.,1.);
        outgoingLight = mix(vec3(.058,.41,.57)+vColor.rgb*.29,vec3(1.33,1.8,2.),glare);
        diffuseColor.a = smoothstep(0.,.25,strength)*(.34+strength*.25+.29*glare) *
          smoothstep(.0,.1,min(sheet.x,1.-sheet.x));
        #include <opaque_fragment>
      `)
  }
  return new T.Mesh(assembleStatic(parts, true), m)
}

// Moving flecks and foam are shader-driven. Their buffers never grow or
// get rewritten on interaction, a revisit, or a change of save slot.
function spray(w, clock, flow, tex) {
  const count = w.low ? 90 : 186
  const g = new T.BufferGeometry()
  const data = new Float32Array(3 * count)
  for (let i = 0; i < count; i++) {
    data[i * 3] = ((i % 3) - 1) * 10.4
    data[i * 3 + 1] = i * 0.381966
    data[i * 3 + 2] = i * 0.13139
  }
  g.setAttribute('position', new T.BufferAttribute(data, 3))
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.47, -11.48), 13)
  const m = new T.PointsMaterial({
    map: tex || null, color: 0xd1fffb, size: 0.36, depthWrite: false, transparent: true,
    blending: T.AdditiveBlending, opacity: 0.75,
  })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { flow, clock })
    shader.vertexShader = 'uniform vec3 flow; uniform float clock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float activeFall=position.x<0.?flow.x:position.x>0.?flow.z:flow.y;
        float a=position.z*57.;
        float t=fract(clock*(.72+.53*fract(position.z))+position.y);
        float span=1.13*activeFall;
        transformed=vec3(position.x+sin(a)*span*(t+.58),
          .943+span*4.*t*(1.-t)*(.26+fract(position.z)*.79),
          -11.46+cos(a)*span*(.46+t*.66));
        // Some drivers clamp gl_PointSize to a one-pixel minimum.
        if(activeFall<.01) transformed.y=-200.;
      `).replace('gl_PointSize = size;', 'gl_PointSize = size * span * (1.22-t);')
  }
  return new T.Points(g, m)
}

export function prismAqueduct(site, low, texture, tex) {
  const w = workshop(site, low)
  const { group, solids } = w
  const lintels = []
  function wall(x, z, width, depth, bottom, top) {
    lintels.push({
      x: x + site.x, z: z + site.z, w: width, d: depth,
      bottom: site.y + bottom, top: site.y + top,
    })
  }
  arcade(w, wall)
  millWheel(w)
  court(w, wall)
  const flow = { value: new T.Vector3() }
  const clock = { value: 0 }, twilight = { value: 0 }, power = { value: 0 }
  const moving = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const rock = limestone(texture, twilight, power)
  const glass = new T.MeshBasicMaterial({ vertexColors: true })
  glass.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { flow, clock })
    shader.vertexShader = 'uniform vec3 flow; uniform float clock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        // The gate court ends at z=6. Front lanterns share this glass batch
        // but must never take part in the moving drop animation.
        if (abs(position.x)<10. && position.z<6. && position.y<2.85) {
          float f = position.x < -5. ? flow.x : position.x > 5. ? flow.z : flow.y;
          if(position.y>1.7) {
            transformed.y += .092*sin(clock*2.1+position.x) - .35*f;
            transformed.y -= (position.y-2.25)*.38*f;
          }
          float wave = .5+.5*cos(clock*3.+position.z*1.4);
          if(position.y<.12) vColor.rgb*=.18+f*(1.2+wave);
          else {
            float facet=.71+.29*normal.y+.13*normal.x;
            vColor.rgb=mix(vColor.rgb*(1.79+.4*wave),vec3(.12,1.,.7),f)*facet;
          }
        }
      `)
  }
  function add(name, mesh) {
    mesh.name = 'Prism · ' + name
    group.add(mesh)
    return mesh
  }
  function batch(name, parts, material = rock) {
    return add(name, new T.Mesh(assembleStatic(parts), material))
  }
  batch('Arcade', w.stone)
  const trim = batch('Mosaic', w.filigree)
  const wheel = batch('Mill wheel', w.rotor)
  wheel.position.set(0, 6.25, -11.6)
  batch('Beacons', w.light, glass)
  const water = add('Spillways', cataracts(w, clock, flow))
  const mist = add('Spray', spray(w, clock, flow, tex))
  const flock = springSwifts(w, clock)
  add('Swifts', flock.birds)
  let last = -1, velocity = 0, previous = 0
  function update(time, eye, dusk = 0, stage = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 536 : 520) ** 2
    if (!group.visible) {
      last = -1
      return
    }
    trim.visible = d2 < (low ? 112 : 175) ** 2
    water.visible = !!stage && d2 < (low ? 175 : 265) ** 2
    mist.visible = moving && !!stage && d2 < (low ? 62 : 89) ** 2
    // A missing bit means a different journal. Don't carry the previous
    // save's spray, rotor speed or water into the newly loaded courtyard.
    if ((stage & previous) !== previous) {
      last = -1
      velocity = wheel.rotation.z = 0
    }
    previous = stage
    const dt = last < 0 ? 0 : Math.min(0.12, Math.max(0, time - last))
    const f = !moving || last < 0 ? 1 : 1 - Math.exp(-dt * 3.4)
    const v = flow.value
    v.x += ((stage & 1) - v.x) * f
    v.y += (((stage >> 1) & 1) - v.y) * f
    v.z += (((stage >> 2) & 1) - v.z) * f
    twilight.value = dusk
    power.value = (v.x + v.y + v.z) / 3
    glass.color.setScalar(1.2 + 0.56 * dusk)
    const wake = moving && stage === 7 && d2 < 92 ** 2
      ? T.MathUtils.smoothstep(Math.min(v.x, v.y, v.z), 0.49, 0.99) *
        (1 - T.MathUtils.smoothstep(d2, 70 ** 2, 92 ** 2))
      : 0
    flock.update(time, eye, wake)
    if (moving) {
      const speed = stage === 7 ? 0.32 : flowCount(stage) * 0.073
      velocity += (speed - velocity) * f
      wheel.rotation.z -= velocity * dt
      clock.value = time
    }
    last = time
  }
  update(0, site)
  return { group, solids, lintels, update }
}
