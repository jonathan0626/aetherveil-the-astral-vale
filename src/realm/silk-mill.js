import * as T from 'three'
import { workshop } from './frontiers.js'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { sin, cos, PI } = Math
const tau = 2 * PI
const timber = 0x492734, copper = 0xb76539, brass = 0xf9bc57, cream = 0xf6dfad
const slate = 0x214355, green = 0x226e74, rose = 0xb33148, amber = 0xffb855
const hubY = 11.15, hubZ = -1.55
const sides = [-1, 1]

// A plaster drum above two courses of fieldstone. The mullions, rafters
// and dormer cheeks follow the same eight wall faces as the half-timbering.
function millTower(w) {
  const { stone, filigree: trim, light, form, solid, column, block, branch, gem, ring } = w
  const octagon = new T.CylinderGeometry(1, 1, 1, 8, 1, false, PI / 8)
  const course = (color, y, r, h, batch = stone) =>
    form(batch, octagon, color, 0, y, -7, r, h, r)
  for (const row of [
    [0x655462, .28, 4.68, .77], [0x97817c, .94, 4.23, .63],
    [timber, 1.33, 4.32, .2], [cream, 2.65, 3.75, 2.48], [timber, 3.95, 4.1, .29],
    [copper, 4.12, 4.15, .09], [0xe4bf98, 5.77, 3.38, 3.28], [timber, 7.3, 3.62, .25],
    [cream, 9.2, 3.11, 3.7], [timber, 10.97, 3.48, .24],
    [copper, 11.16, 3.61, .14], [slate, 11.33, 3.89, .23],
  ]) course(...row)
  solid(0, -7, 4.52, 1.45)
  solid(0, -7, 3.84, 4.17, 1.35)
  solid(0, -7, 3.48, 11.49, 4.12)
  solid(0, -7, 2.72, 14.43, 11.24)
  solid(0, -7, .65, 18.91, 14.35)

  // An ogee cap with rolled copper eaves and a gilded needle.
  const cap = [[3.95,11.46],[3.54,11.8],[3.26,12.31],[2.77,13.45],
    [1.97,14.34],[.97,14.99],[.38,15.8],[.07,17.67]]
  for (let i = 1; i < cap.length; i++) {
    const [a, y] = cap[i - 1], [b, end] = cap[i]
    const strip = new T.CylinderGeometry(b, a, end - y, 16, 1, false, PI / 16)
    form(stone, strip, i % 2 ? slate : green, 0, (end + y) / 2, -7, 1)
    course(i === cap.length - 1 ? brass : copper, y, a + .046, .086, trim)
  }
  form(stone, gem, brass, 0, 17.91, -7, .31, .98, .31)
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4
    const point = (x, y, z) => [cos(a) * x + sin(a) * z, y, cos(a) * z - sin(a) * x - 7]
    const board = (list, color, x, y, z, width, h, d, angle = 0) =>
      form(list, block, color, ...point(x, y, z), width, h, d, 0, a, angle)
    for (const [y, r, h] of [[2.66, 3.46, 2.6], [5.69, 3.12, 3.1], [9.14, 2.88, 3.6]]) {
      board(stone, timber, -r * .41, y, r, .23, h, .22)
      for (const s of sides) {
        board(trim, timber, s * .88, y - h * .26, r, .13, h * .58, .135, s * .48)
        board(trim, copper, s * .72, y + h * .41, r + .065, .13, h * .29, .13, s * .91)
      }
      if (!i && y === 2.66) continue
      const t = y + .14
      board(stone, timber, 0, t, r + .04, 1.23, 1.87, .19)
      board(light, i % 3 ? amber : 0xffde89, 0, t, r + .15, .89, 1.57, .08)
      board(trim, timber, 0, t, r + .2, .074, 1.63, .06)
      for (const s of sides) board(trim, timber, 0, t + s * .29, r + .2, .94, .065, .06)
      board(trim, green, 0, t - .92, r + .17, 1.52, .18, .5)
      board(trim, brass, 0, t - .82, r + .4, 1.57, .07, .063)
    }
    if (i % 2) {
      board(stone, timber, 0, 12.04, 3.26, 1.34, 1.36, 1.04)
      board(light, amber, 0, 12.03, 3.79, .9, 1.04, .03)
      board(trim, timber, 0, 12.03, 3.82, .1, 1.1, .07)
      for (const s of sides) {
        board(stone, slate, s * .43, 12.95, 3.14, 1.34, .2, 1.99, -s * .83)
        board(trim, brass, s * .43, 12.95, 4.17, 1.37, .1, .1, -s * .83)
      }
    }
    for (let j = 1; j < cap.length - 1; j++) {
      const [r0,y0] = cap[j - 1], [r1,y1] = cap[j]
      branch(trim, copper, point(0,y0,r0), point(0,y1,r1), .04, column)
    }
  }

  // Recessed workshop doors, a transom and two hooded wall lanterns.
  form(stone, block, timber, 0, 1.87, -3.29, 2.1, 2.75, .72)
  for (let i = 0; i < 8; i++)
    form(trim, block, i % 2 ? green : 0x20565d, (i - 3.5) * .222, 1.83, -2.91, .21, 2.38, .1)
  for (const s of sides) {
    for (const y of [1.06,2.63]) {
      form(trim, block, timber, s * .58, y, -2.817, .78, .15, .098)
      form(trim, gem, brass, s * .24, y, -2.72, .085)
    }
    form(trim, ring, brass, s * .17, 1.82, -2.73, .114)
    form(stone, block, timber, s * 1.25, 2.61, -3.27, .18, .16, .94)
    form(light, column, amber, s * 1.25, 2.24, -2.85, .185, .48, .185)
    for (const y of [1.98,2.49]) form(trim, column, brass, s * 1.25, y, -2.85, .234, .09, .234)
  }
  form(stone, block, green, 0, 3.33, -3.23, 2.82, .18, 1.21, .22)
  form(trim, block, brass, 0, 3.2, -2.62, 2.92, .075, .08)
  for (let i = 0; i < 3; i++) {
    const z = -1.84 - i * .42
    form(stone, block, i % 2 ? 0x94817e : 0x796876, 0, .106 + i * .22, z, 2.28, .22, .46)
    solid(0, z, .68, .22 + i * .22)
  }
}

// Billow each strip along the spar and stitch the hem with a contrasting
// border. The mast and cloth rotate as one rigid assembly in front of the eaves.
function millSails(w) {
  const { form, branch, block, rotor, stone, column, gem } = w
  const blade = (left, right, foot, tip) => {
    const g = new T.PlaneGeometry(1, 1, right - left > .5 ? 5 : 1, Math.ceil((tip - foot) * 9))
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = left + (right - left) * (p.getX(i) + .5)
      const t = foot + (tip - foot) * (p.getY(i) + .5)
      p.setXYZ(i, .02 + u * (.83 + t * 1.06), 1.74 + t * 5.48 - .34 * u,
        .026 + .29 * sin(PI * u) * sin(t * PI) + .033 * sin(5 * t * PI) * u)
    }
    g.computeVertexNormals()
    return g
  }
  // Shared rows along the curved seams avoid light leaking between panels.
  const sail = []
  for (const [foot, tip, color] of [[0,.12,copper],[.12,.81,cream],[.81,.87,brass],[.87,1,rose]]) {
    sail.push([blade(0,.11,foot,tip),rose], [blade(.11,.94,foot,tip),color],
      [blade(.94,1,foot,tip),brass])
  }
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2
    const xy = (x, y, z) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z]
    for (const [panel, color] of sail) form(rotor, panel, color, 0, 0, 0, 1, 1, 1, 0, 0, a)
    form(rotor, block, timber, ...xy(0,3.77,0), .2, 7.54, .21, 0, 0, a)
    for (let j = 0; j <= 6; j++) {
      const u = j / 6, y = 1.74 + 5.48 * u
      branch(rotor, copper, xy(-.17,y,-.036), xy(.93+u*1.06,y-.36,-.036), .068, block)
      form(rotor, gem, brass, ...xy(0,y,.14), .09)
    }
    branch(rotor, timber, xy(.85,1.37,-.05), xy(1.91,6.85,-.05), .084, block)
    form(rotor, gem, brass, ...xy(0,7.49,0), .17, .33, .17, 0, 0, a)
  }
  form(stone, column, timber, 0, hubY, -3, .52, 3.12, .52, PI / 2)
  for (const [r,z,c] of [[.85,0,timber],[.73,.17,brass],[.6,.32,green],[.4,.46,copper]])
    form(rotor, column, c, 0, 0, z, r, .19, r, PI / 2)
  form(rotor, gem, brass, 0, 0, .54, .25)
}

function dyeYard(w, silk) {
  const { stone, filigree: trim, branch, form, block, gem, column, solid, low } = w
  const random = prng(16723)
  const z = -6.9
  for (const x of [5.7, 12]) {
    form(stone, column, timber, x, 2.23, z, .13, 4.55, .13)
    form(stone, gem, brass, x, 4.55, z, .24, .47, .24)
    for (const y of [.21,3.77,4.17])
      form(trim, column, copper, x, y, z, .196, .14, .196)
    solid(x, z, .21, 4.84)
  }
  form(stone, block, timber, 8.85, 4, z, 6.44, .13, .13)
  const scarf = new T.PlaneGeometry(1, 1, 7, 5)
  const p = scarf.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = .5 - p.getY(i)
    p.setXYZ(i, p.getX(i), -t, .06 * sin(14 * p.getX(i)) + .32 * t * t)
  }
  scarf.computeVertexNormals()
  const colors = [rose, cream, green, 0xf89d58, 0x885182, 0x4aabb3]
  for (let i = 0; i < colors.length; i++) {
    const x = 6.36 + i
    form(silk, scarf, colors[i], x, 0, 0, .91, i % 2 ? 2.04 : 2.65, 1)
    for (const s of sides) form(trim, block, brass, x + s*.33, 4, z, .08, .23, .21)
  }
  for (const [x,z,r] of [[-5.3,-5.4,.68],[-6.36,-5.1,.52],[4.68,-4.31,.49]]) {
    form(stone,column,copper,x,r,z,r,r*2,r)
    for (const y of [.2,1,1.93]) form(trim,column,timber,x,r*y,z,r+.04,.1,r+.04)
    form(trim,column,green,x,r*2,z,r*.81,.035,r*.81)
    solid(x,z,r,2*r)
  }
  // Group stems, seed heads and wildflowers into the same near draw.
  const straw = new T.CylinderGeometry(.014,.024,1,4,1,true)
  for (let i=0;i<(low?106:194);i++) {
    const side = i%3 ? -1 : 1
    const x = side*(4.3+random()*9), z = -1.03-random()*3.2
    const h = .36+random()*.69
    branch(trim,0xa69b45,[x,0,z],[x+.12,h,z],1,straw)
    if (i%4) form(trim,gem,i%2?brass:0xedc481,x+.126,h,z,.065,.22,.069,0,0,-.32)
    else {
      for (const s of sides)
        form(trim,gem,i%8?0xc497ea:0xe27281,x+.12,h,z,.178,.066,.071,0,s*.76)
      form(trim,gem,amber,x+.12,h+.036,z,.047)
    }
  }
}

function spoolParts(w) {
  const { form, gem, column } = w
  const parts = []
  const roll = new T.CylinderGeometry(1, 1, 1, w.low ? 12 : 20)
  form(parts, roll, rose, 0, 0, 0, .262, .56, .262)
  for (const side of sides) {
    form(parts, roll, brass, 0, side*.309, 0, .354, .078, .354)
    form(parts, column, copper, 0, side*.37, 0, .113, .11, .113)
  }
  const strand = new T.TorusGeometry(.263,.015,4,w.low ? 14 : 24)
  for (let j=0;j<13;j++)
    form(parts,strand,j%4?0xff3446:brass,0,-.241+.04*j,0,1,1,1,PI/2,0,.072*sin(j))
  const loose = new T.CatmullRomCurve3([[0,.18,.25],[.33,.1,.24],[.5,-.2,.15],[.48,-.48,.12],
    [.23,-.6,.07],[.09,-.45,.13],[.27,-.41,.23],[.66,-.59,.2]].map(a=>new T.Vector3(...a)))
  form(parts, new T.TubeGeometry(loose,32,.016,5), 0xff5244, 0,0,0,1)
  form(parts, gem, brass,.66,-.59,.2,.072)
  return parts
}

export function silkMill(site, low, texture, tex) {
  const w = workshop(site, low)
  const { group, solids } = w
  group.name = 'Silk Mill'
  // Flush stones only need their exposed faces. An irregular heptagon
  // avoids the base and side walls of fifty buried cylinders.
  const path = new T.Shape()
  path.moveTo(-.94,-.68)
  for (const [x,y] of [[.35,-.95],[.93,-.72],[1,.51],[.65,.94],[-.72,.86],[-.97,.39]])
    path.lineTo(x,y)
  path.closePath()
  const flag = new T.ShapeGeometry(path).rotateX(-PI/2)
  for (let row=0; row<10; row++) {
    const width = row < 4 ? 3 : row < 7 ? 2 : 1
    for (let i=-width; i<=width; i++) {
      const c = [0x94755d,0xa58974,0x876858,0x927c71][(i+row*3+4)%4]
      w.form(w.filigree,flag,c,i*1.06 + .12*sin(row),.017,row-.75,.507,1,.49,0,i*PI+.04*sin(row+i))
    }
  }
  millTower(w)
  millSails(w)
  const silk = []
  dyeYard(w, silk)
  const lintels = []
  function beam(x, z, width, depth, bottom, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w: width, d: depth,
      bottom: site.y + bottom, top: site.y + top })
  }
  // Keep the flight envelope of the sail tips clear of the pedestrian path.
  for (let i = -8; i <= 8; i++) {
    const reach = Math.sqrt(7.85 ** 2 - Math.max(0, Math.abs(i) - .5) ** 2)
    beam(i, hubZ + .33, 1, 1.02, hubY - reach, hubY + reach)
  }
  beam(8.85, -6.7, 6.4, 1.29, 1.2, 4.2)

  const plaster = new T.MeshLambertMaterial({ vertexColors: true, map: texture ?? null })
  if (texture) plaster.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec3 n = abs(normal);
      vMapUv = (n.y > max(n.x,n.z) ? position.xz : n.x > n.z ? position.zy : position.xy)
        * vec2(.18,.27);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 grain=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=.71+.38*grain.r+.19*grain.b;
    `)
  }
  const warm = new T.MeshBasicMaterial({ vertexColors: true })
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const batch = (name, parts, material) => {
    const mesh = new T.Mesh(assembleStatic(parts), material)
    mesh.name = group.name + ' · ' + name
    mesh.receiveShadow = material !== warm
    group.add(mesh)
    return mesh
  }
  batch('Tower', w.stone, plaster)
  batch('Windows', w.light, warm)
  const fine = batch('Toolwork', w.filigree, plaster)
  const wheel = batch('Sails', w.rotor, cloth)
  wheel.position.set(0, hubY, hubZ)
  const scarves = batch('Dye line', silk, cloth)
  scarves.position.set(0,4,-6.9)
  const reel = batch('Lost spool', spoolParts(w), new T.MeshPhongMaterial({
    vertexColors: true, emissive: 0x601609, shininess: 42, specular: 0xffca8b,
  }))
  reel.position.set(0,1.17,1)
  const sparks = []
  for (let i=0;i<18;i++) {
    const a = tau*i/18, r = .56+.19*cos(3*a)
    w.form(sparks,w.gem, i%2?amber:0xffefac,cos(a)*r,.64*sin(2*a),sin(a)*r,.023,.051,.023)
  }
  const motes = batch('Gold dust', sparks, warm)
  motes.position.copy(reel.position)
  const moving = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  function update(time, eye, dusk = 0, found = false) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 445 : 426) ** 2
    if (!group.visible) return
    const t = moving ? time : 0
    warm.color.setScalar(1.24 + dusk * 1.35)
    wheel.rotation.z = .33 - t * .24
    fine.visible = d2 < (low ? 97 : 150) ** 2
    scarves.visible = d2 < 245 ** 2
    scarves.rotation.x = -.07 + .108 * sin(1.47 * t) + .052 * sin(2.81 * t)
    reel.visible = motes.visible = !found && d2 < 69 ** 2
    if (!reel.visible) return
    reel.position.y = motes.position.y = 1.17 + .096 * sin(1.96 * t)
    reel.rotation.set(.14, t * .59, -.26)
    motes.rotation.y = -t * .84
  }
  update(0,site)
  return { group, solids, lintels, update }
}
