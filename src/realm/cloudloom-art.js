import * as T from 'three'
import { workshop } from './frontiers.js'
import { assembleStatic } from './static-batch.js'

const gold = 0xe5ae54, cream = 0xe7d4ae, stone = 0xb09b81
const midnight = 0x202d48, patina = 0x155961, sun = 0xffc36d, ice = 0x7aece2
const pi = Math.PI
const axis = -16.5

// The tower bears on two rows of open arches. Build the intrados and the
// flight clearances from the same curve, keeping the floor open to the rear.
function arcade(w) {
  const { site, form, stone: body, light, filigree: trim, solid, block, column, gem, low } = w
  const lintels = []
  function roof(x, z, width, depth, bottom, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w: width, d: depth,
      bottom: site.y + bottom, top: site.y + top })
  }
  const rise = t => 3.86 * (1 - t ** 1.36) ** .58
  const span = new T.Shape()
  span.moveTo(-1, 0)
  for (let i = -15; i <= 16; i++) span.lineTo(i/16, rise(Math.abs(i/16)))
  span.lineTo(1, 4.58)
  span.lineTo(-1, 4.58)
  span.closePath()
  const arcade = new T.ExtrudeGeometry(span, { depth: 1, bevelEnabled: false })
  const mouldings = [3.7,4.2].map(r => {
    const cord = new T.CatmullRomCurve3(Array.from({length: 33}, (_, i) =>
      new T.Vector3(r*(i-16)/16, rise(Math.abs(i-16)/16) + .12, 0)))
    return new T.TubeGeometry(cord, low ? 24 : 40, .058, 5)
  })
  const shaft = new T.CylinderGeometry(.84, 1, 1, low ? 8 : 12)
  for (const z of [-12, -21]) {
    const face = z > axis ? 1 : -1
    for (const x of [-14,-5,5,14]) {
      for (const [h, r, height, c] of [
        [.13, 1.16, .42, midnight], [.42, 1.05, .19, stone], [.59, .88, .16, gold],
        [2.32, .77, 3.35, cream], [3.93, .81, .25, gold], [4.15, 1, .26, patina],
        [4.38, 1.1, .21, stone],
      ]) form(body, c === cream ? shaft : column, c, x,h,z,r,height,r)
      solid(x,z,1.03,8.74)
      for (let i = 0; i < 8; i++) {
        const a = i*pi/4
        const sx = Math.sin(a), sz = Math.cos(a)
        form(trim, shaft, stone, x+sx*.66,2.32,z+sz*.66,.083,3.26,.083)
        form(trim, gem, gold, x+sx*.85,4.99,z+sz*.85,.11,.72,.11)
      }
      form(body, block, stone, x,6.54,z,1.67,4.16,1.66)
      form(body, gem, midnight, x,6.55,z+face*.85,.75,1.83,.26)
      form(trim, gem, gold, x,6.55,z+face*.99,.5,1.49,.22)
      form(light, gem, ice, x,6.55,z+face*1.12,.31,1.13,.19)
      for (const facing of [-1,1]) {
        form(trim, block, gold, x,2.18,z+facing*.74,.32,2.12,.13)
        form(light, gem, sun, x,2.24,z+facing*.86,.167,.78,.12)
      }
    }
    for (const x of [-9.5,0,9.5]) {
      const r = x ? 3.7 : 4.2
      const bead = mouldings[x ? 0 : 1]
      form(body, arcade, cream, x,4.12,z-.68,r,1,1.36)
      for (const side of [-1,1]) {
        form(trim, bead, gold, x,4.12,z+.69*side,1)
        form(trim, bead, patina, x,4.36,z+.69*side,1)
        for (let i = -5; i <= 5; i++) {
          const t=i/6
          form(trim,gem,gold,x+r*t,4.36+rise(Math.abs(t)),z+.71*side,.08,.14,.061)
        }
      }
      for (let j = -5; j <= 5; j++)
        roof(x+2*r*j/11,z,2*r/11,1.43,4.12+rise((Math.abs(j)*2+1)/11),8.7)
      form(trim, column, gold,x,7.22,z,.04,1.54,.04)
      form(light, gem, sun,x,6.47,z,.29,.64,.29)
      solid(x,z,.27,7.95,5.88)
    }
  }
  // Painted soffits between the arches, with a continuous brass thread.
  for (const z of [-11.12,-21.88]) {
    for (const x of [-14,-5,5,14]) {
      const sign = z > axis ? 1 : -1
      form(trim,block,patina,x,6.49,z,1.54,4.06,.062)
      for (const side of [-1,1])
        form(trim,block,gold,x+.72*side,6.49,z+sign*.04,.053,4.06,.04)
    }
    for (let j=-16; j<=16; j++) {
      const x=j*.93
      form(trim,gem,j%2 ? gold : ice,x,9.17,z+Math.sign(z-axis)*1.13,.32,.16,.052)
    }
  }
  // The compass on the floor is mirrored by an inset rosette overhead.
  for (const [y,c,width,depth,h] of [
    [8.72,midnight,31.6,12,.43], [8.96,gold,32,12.4,.105],
    [9.2,patina,31.4,12,.4], [9.47,midnight,30.8,11.7,.19],
  ]) form(body,block,c,0,y,axis,width,h,depth)
  roof(0,axis,31.6,12,8.51,9.57)
  const paving = new T.CylinderGeometry(1,1,1,low?32:64)
  form(body,paving,midnight,0,.006,axis,6.05,.05,6.05)
  for (const r of [5.88,5.51,3.72,1.24])
    form(trim, w.ring, gold,0,.038,axis,r,r,.23,pi/2)
  form(trim,w.ring,gold,0,8.48,axis,3.65,3.65,1.1,pi/2)
  form(trim,w.ring,patina,0,8.48,axis,3.41,3.41,1.3,pi/2)
  form(light,gem,ice,0,8.38,axis,.89,.34,.89)
  for (let j = 0; j < 16; j++) {
    const a=j*pi/8
    const x=Math.sin(a), z=Math.cos(a)
    form(trim,gem,j%2?patina:gold,x*2.81,.052,axis+z*2.81,.46,.017,j%2?1.17:2.21,0,a)
    form(light,gem,j%2?ice:sun,x*5.07,.065,axis+z*5.07,.14,.017,.32,0,a)
    form(trim,gem,gold,x*1.93,8.42,axis+z*1.93,.39,.14,1.51,0,a)
    form(light,gem,j%2?ice:sun,x*1.93,8.35,axis+z*1.93,.21,.096,1.1,0,a)
  }
  return lintels
}

function tower(w) {
  const {form, stone: body, filigree: trim, light, column, gem, solid, spike} = w
  const collar = new T.CylinderGeometry(1,1,1,16)
  const profile = [[5.02,9.5],[4.88,10.1],[4.53,10.36],[3.73,10.93],
    [3.54,12.82],[3.22,13.22],[2.83,13.6],[2.53,14.6],[1.95,16.55],
    [1.53,19.88],[1.46,22.34],[1.93,23.95],[2.57,24.54],[2.66,25.05]]
  const neck = new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(x,y)), w.low?16:32)
  form(body,neck,cream,0,0,axis,1)
  solid(0,axis,4.92,13,9.54)
  solid(0,axis,2.55,25.11,13)
  for (const [r,y,h,c] of [[5.07,9.86,.22,gold],[4.66,10.3,.21,midnight],
    [3.73,12.85,.28,patina],[3.38,13.32,.19,gold],[2.68,14.55,.2,patina],
    [2.11,16.52,.17,gold],[1.57,21.84,.17,gold],[2.67,24.58,.31,midnight],
    [2.77,24.85,.2,gold],[2.58,25.02,.14,patina]]) form(body,collar,c,0,y,axis,r,h,r)
  for (let j=0;j<12;j++) {
    const a=j*pi/6, x=Math.sin(a),z=Math.cos(a)
    form(body,gem,midnight,x*3.72,11.82,axis+z*3.72,.68,1.21,.31,0,a)
    form(light,gem,sun,x*3.96,11.82,axis+z*3.96,.43,.97,.15,0,a)
    form(trim,gem,patina,x*1.98,18.48,axis+z*1.98,.34,4.21,.29,0,a)
    form(trim,gem,gold,x*1.91,18.47,axis+z*1.91,.14,3.2,.46,0,a)
    form(body,column,patina,x*2.08,26.93,axis+z*2.08,.099,3.88,.099)
    form(trim,spike,gold,x*2.41,29.21,axis+z*2.41,.16,1.43,.16)
  }
  form(body,collar,midnight,0,28.82,axis,2.85,.37,2.85)
  form(body,collar,gold,0,29.04,axis,2.95,.13,2.95)
  form(body,spike,patina,0,31.07,axis,2.94,4.16,2.94)
  form(body,spike,gold,0,33.33,axis,.46,3.28,.46)
  form(light,gem,ice,0,34.55,axis,.4,.86,.4)
  solid(0,axis,2.58,30,25)
  solid(0,axis,1.63,35,30)
  for (const sign of [-1,1]) {
    form(body,w.ring,gold,0,27,axis,1.84,1.84,1.84,0,sign*.72)
    for (const x of [-14,-5,5,14]) {
      const z=axis+sign*4.5
      form(trim,w.column,stone,x,9.94,z,.71,1.03,.71)
      form(body,spike,midnight,x,11.74,z,.92,2.92,.92)
      form(light,gem,sun,x,13.25,z,.18,.49,.18)
      solid(x,z,.75,13.41,9.54)
    }
  }
  form(light,gem,sun,0,26.94,axis,1.31,1.87,1.31)
}

function cloth(cols, rows, shape) {
  const g = new T.PlaneGeometry(1,1,cols,rows)
  const {position, uv} = g.attributes
  for (let i=0; i<position.count; i++)
    position.setXYZ(i, ...shape(uv.getX(i),uv.getY(i)))
  g.computeVertexNormals()
  return g
}

// Two different cuts on each yard. The top edge follows the spar exactly;
// billow and folds taper away at the mast and at both outer hems.
function sails(w, clock, power) {
  const parts = []
  for (const sign of [-1,1]) {
    for (const [root,top,reach,rake,depth,color] of [
      [1.34,23.53,19.3,4.28,6.22,0x0da8a7],
      [1.97,16.58,14.42,3.41,3.03,0xf19842],
    ]) {
      const start = [sign*root,top,axis]
      const end = [sign*(root+reach),top+rake,axis]
      w.branch(w.stone,gold,start,end,.104,w.column)
      w.form(w.light,w.gem,sun,...end,.27,.45,.27)
      w.branch(w.filigree,gold,[0,top+4,axis],end,.034,w.column)
      const silk = cloth(w.low?20:32, w.low?6:12, (u,v) => {
        const t = Math.sin(pi*u) * Math.sin(pi*v)
        const width = depth * (1-u**2) + .07
        return [sign*(root+reach*u), top+rake*u-width*(1-v),
          axis+t*(2.83+.148*Math.sin(44*u+1.6*v))]
      })
      w.form(parts,silk,color,0,0,0,1)
    }
  }
  const mat = new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide})
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {clock,power})
    shader.vertexShader = 'varying vec2 silk; uniform float clock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        silk=uv;
        float wind=sin(3.14159*uv.x)*sin(3.14159*uv.y);
        transformed.z+=wind*.54*sin(uv.x*8.+uv.y*4.+clock*1.9+position.x*.25);
      `)
    shader.fragmentShader = 'varying vec2 silk; uniform float clock, power;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 edge=min(silk,1.-silk);
        float inset=min(edge.x*2.,edge.y);
        float hem=1.-smoothstep(.029,.043,inset);
        vec2 st=vec2(silk.x*11.,silk.y*3.);
        float jewel=abs(fract(st.x)-.5)+abs(st.y-.42);
        float braid=1.-smoothstep(.032,.084,abs(jewel-.245));
        float strand=1.-smoothstep(.003,.012,abs(inset-.08));
        float thread=max(max(hem,strand),braid);
        float current=.5+.5*sin(18.*silk.x-3.*clock);
        outgoingLight+=vColor.rgb*(.31+.22*silk.y);
        outgoingLight=mix(outgoingLight, vec3(1.,.64,.23)*(.84+power*current),thread);
        #include <opaque_fragment>
      `)
  }
  const mesh = new T.Mesh(assembleStatic(parts,true),mat)
  mesh.geometry.boundingSphere.radius += .55
  return mesh
}

// Build the leader and its small companion from the same geometry. The sweep
// of the leading edge, scalloped trailing fins and two split tails carry
// the silhouette even when seen directly from the ground.
function kite(w, clock) {
  const parts = []
  for (const side of [-1,1]) {
    const wing = (u,v) => [
      side*(.09+3.46*u),
      -.32*Math.sin(pi*u)+.4*u*u+.16*Math.sin(pi*v),
      1.18-1.38*u**1.52-(1-v)*(.065+2.82*(1-u)**1.65),
    ]
    w.form(parts,cloth(18,5,wing),ice,0,0,0,1)
    for (const v of [0,1]) for (let i=0;i<10;i++)
      w.branch(parts,v?sun:patina,wing(i/10,v),wing((i+1)/10,v),.044,w.column)
    for (let i=1;i<=6;i++) {
      const u=i/8
      w.form(parts,w.gem,midnight,...wing(u,.52),.14,.079,.83*(1-u),0,-side*.45)
      w.form(parts,w.gem,cream,...wing(u,.51),.073,.095,.56*(1-u),0,-side*.45)
    }
    w.form(parts,w.gem,sun,side*.31,-.11,.94,.084,.135,.074)
    const streamer = cloth(16,1,(u,v) => [
      side*(.16+.54*u+.24*Math.sin(5*u)+(v-.5)*(.21-.17*u)),
      -.11-.46*u+.19*Math.sin(8*u),-.87-u*4.62,
    ])
    w.form(parts,streamer,sun,0,0,0,1)
  }
  w.form(parts,w.gem,patina,0,0,-.04,.47,.39,1.63)
  w.form(parts,w.gem,cream,0,-.18,.16,.32,.28,1.14)
  const mat = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide})
  mat.onBeforeCompile = shader => {
    shader.uniforms.clock = clock
    shader.vertexShader = 'uniform float clock;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float span=abs(position.x);
        transformed.y+=span*span*.093*sin(clock*2.3-span*.45+position.z*.2);
        transformed.y+=max(0.,-position.z-1.5)*.137*sin(clock*3.+position.z*2.);
        vColor.rgb*=1.45+.45*abs(normal.y);
      `)
  }
  const mesh = new T.Mesh(assembleStatic(parts),mat)
  mesh.geometry.boundingSphere.radius += 1.22
  return mesh
}

// Slate tesserae and two stitched borders echo the weave in the sails.
function bellCourt(w) {
  const {form, block, gem, stone: body, filigree: trim} = w
  const shades = [0x63647a,0x67677b,0x606578,0x6a6e82,0x696978]
  for (let row = -10; row <= 12; row++) {
    const width = row < -4 || row > 8 ? 2 : row > 5 ? 5 : 8
    for (let col = -width; col <= width; col++) {
      if (width === 8 && Math.abs(col) + Math.abs(row) > 11) continue
      const border = Math.abs(col) === width
      const color = border ? midnight : shades[Math.abs(row*7 + col*3 + row*col) % shades.length]
      form(body,block,color,col,-.023,row,.992,.088,.992)
      if (border) {
        form(trim,gem,gold,col,.026,row,.23,.009,.45)
        form(trim,gem,patina,col,.034,row,.115,.006,.27)
      }
    }
  }
  for (const x of [-5,0,5]) {
    const z = x === 0 ? -2 : 0
    for (const [r, y, c] of [[1.92,.026,gold],[1.84,.034,midnight],[1.47,.042,patina]]) {
      form(trim,w.column,c,x,y,z,r,.008,r,0,pi/8)
    }
    for (let j=0;j<8;j++) {
      const a = pi*j/4
      form(trim,gem,gold,x+1.14*Math.sin(a),.051,z+1.14*Math.cos(a),.085,.008,.26,0,a)
    }
  }
  for (const sign of [-1,1]) {
    for (let z = 2; z <= 11; z++) {
      form(trim,block,gold,sign*1.46,.026,z,.058,.009,.992)
      form(trim,block,patina,sign*1.3,.026,z,.16,.008,.992)
    }
  }
}

// A low verge of windflowers sits outside the crew routes. All blooms
// share the existing inlay draw and retire with the lattice at distance.
function windflowers(w) {
  const { form, filigree, gem, bush } = w
  for (const side of [-1,1]) {
    for (let i=0; i<22; i++) {
      const x=side*(10.8+1.45*Math.sin(i*.36)+.34*Math.sin(i*3.1))
      const z=-7+i*.76
      const h=.36+.19*Math.sin(i*1.34)
      form(filigree,bush,i%2 ? 0x205945 : 0x2a7960,x,.16,z,1.04,h,.81,0,i*.9)
      for (let k=0; k<(w.low?2:4); k++) {
        const a=2.4*k+i
        const u=x+.65*Math.cos(a), v=z+.54*Math.sin(a), y=h+.14+.11*Math.cos(7*a)
        const c=(i+k)%3 ? 0xe79b59 : 0xffd2bc
        form(filigree,gem,0x7fad61,u,.58*y,v,.074,.57*y,.072,0,a,.26)
        form(filigree,gem,c,u-.06*y,y,v,.19,.084,.165,0,a,.21)
        form(filigree,gem,sun,u-.06*y,y+.07,v,.066,.06,.067)
      }
    }
  }
}

function masonry(texture, twilight) {
  const material = new T.MeshLambertMaterial({ vertexColors:true })
  if (!texture) return material
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {grain:{value:texture},twilight})
    shader.vertexShader = 'varying vec3 place, face;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        place=position;
        face=normal;
      `)
    shader.fragmentShader = 'varying vec3 place, face; uniform sampler2D grain; uniform float twilight;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 f=abs(face);
        vec2 st=f.y>max(f.x,f.z)?place.xz:f.x>f.z?place.zy:place.xy;
        vec2 p=st*vec2(.83,1.95);
        p.x+=.5*floor(p.y);
        float speck=texture2D(grain,st*.22).r;
        vec2 edge=abs(fract(p)-.5);
        float fade=1.-smoothstep(.014,.135,fwidth(st.x)+fwidth(st.y));
        float seam=smoothstep(.459,.496,max(edge.x,edge.y))*fade;
        float pale=smoothstep(.13,.32,vColor.b);
        outgoingLight*=.72+.5*speck-.25*seam*pale;
        float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight+=vColor.rgb*(.09+.27*twilight+.32*rim*rim);
        #include <opaque_fragment>
      `)
  }
  return material
}

export function cloudloomSpire(site, low, texture, tex) {
  const w = workshop(site,low)
  const {group,solids} = w
  const lintels = arcade(w)
  bellCourt(w)
  windflowers(w)
  tower(w)
  const moving = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const clock = {value:0}, power = {value:0}, twilight = {value:0}
  const stonework = masonry(texture,twilight)
  const glass = new T.MeshBasicMaterial({vertexColors:true})
  function add(name, mesh) {
    mesh.name = 'Cloudloom · ' + name
    group.add(mesh)
    return mesh
  }
  add('Spindle',new T.Mesh(assembleStatic(w.stone),stonework))
  const trim = add('Inlay',new T.Mesh(assembleStatic(w.filigree),stonework))
  add('Lanterns',new T.Mesh(assembleStatic(w.light),glass))
  add('Silk',sails(w,clock,power))
  const leader = add('Wind ray',kite(w,clock))
  const companion = add('Fledgling',leader.clone())
  companion.scale.setScalar(.61)
  function soar(mesh, angle, height) {
    const x = Math.sin(angle), z = Math.cos(angle)
    mesh.position.set(27*x,height+Math.cos(angle*3)*2,axis+18*z)
    mesh.rotation.set(.09*Math.sin(angle*3),Math.atan2(27*z,-18*x),.24+.13*z,'YXZ')
  }
  // Start the first sweep over the courtyard as the last bell sounds.
  let lifted
  function update(time, eye, dusk=0, completed=false) {
    if (!completed) lifted = undefined
    else if (lifted === undefined) lifted = time
    const d2 = (eye.x-site.x)**2+(eye.z-site.z)**2
    group.visible = d2 < (group.visible?536:520)**2
    if (!group.visible) return
    trim.visible = d2 < (low?112:175)**2
    clock.value = moving?time:0
    power.value = completed?1:0
    twilight.value = dusk
    glass.color.setScalar(1.17+.62*dusk+.48*power.value)
    leader.visible = completed && d2 < (low?178:258)**2
    companion.visible = leader.visible
    if (!leader.visible) return
    const angle = moving ? (time-lifted)*.23-.58 : .34
    soar(leader, angle, 15)
    soar(companion, angle-.51, 12)
  }
  update(0,site)
  return {group,solids,lintels,update}
}
