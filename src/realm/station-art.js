import * as T from 'three'
import { fieldMeshKit } from './field-mesh.js'
import { stations } from './artisan-stations.js'
import { keeperFor } from './constellations.js'

// One coloured mesh per trade, with one shared finish. The fine index range
// (wire, feathers and filigree) drops out before it becomes subpixel noise.
const wood = 0x844328, heart = 0x462637, brass = 0xd99640, gilt = 0xffdb86
const jade = 0x257a76, ink = 0x143650, paper = 0xffefbc, alloy = 0x88afc2
const pi = Math.PI, tau = 2*pi
export function stationKit(low) {
  const bake = fieldMeshKit(low)
  const block = new T.BoxGeometry()
  const base = new T.CylinderGeometry(1,1,1,low ? 10 : 16)
  const flute = new T.CylinderGeometry(.8,1,1,low ? 6 : 10)
  const reed = new T.CylinderGeometry(.45,1,1,low ? 6 : 10)
  const bead = new T.OctahedronGeometry(1)
  const wire = new T.TorusGeometry(1,.032,4,low ? 16 : 32)
  const bell = new T.LatheGeometry([[.05,0],[.08,.04],[.1,.17],[.16,.29],
    [.27,.37],[.34,.39],[.335,.407],[.26,.391],[.15,.319],[.095,.21],[.066,.08],
  ].map(([x,y])=>new T.Vector2(x,y)), low ? 10 : 18)
  const arc = new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(-.36,1.49,0), new T.Vector3(-.14,1.47,0),
    new T.Vector3(.1,1.58,0), new T.Vector3(.31,1.64,0),
  ]),low ? 10 : 20,.032,6)
  const moon = new T.Shape()
  moon.moveTo(.085,.212)
  moon.bezierCurveTo(-.309,.272,-.309,-.272,.085,-.212)
  moon.bezierCurveTo(-.157,-.134,-.157,.134,.085,.212)
  const crescent = new T.ExtrudeGeometry(moon, {
    depth:.011, curveSegments:low ? 10 : 16, bevelSegments:1, bevelSize:.004, bevelThickness:.005,
  })
  const colors = [0x86c4fd,0xf1b6c3,0xffdb86,0xd7f5db,0x69e2cc]
  return k => bake(({ bind, detail, shape, beam, round, ring, petal }) => {
    const { id, hue } = k
    const box = (color,...args) => shape(block,color,...args)
    const disk = (color,y,r,h,glow=0) => shape(base,color,0,y,0,r,h,r,0,0,0,glow)
    const band = (color,y,r,glow=0) => shape(ring,color,0,y,0,r,r,r,0,pi/2,0,glow)
    const dot = (color,x,y,z,r,glow=0) => shape(bead,color,x,y,z,r,r,r,0,0,0,glow)
    const halo = (color,x,y,z,r,fine=false,glow=0) => shape(fine?wire:ring,color,x,y,z,r,r,r,0,0,0,glow)
    const turn = (n,x,y,z) => bind(n,x,y,z)
    const tipped = id === 'nori', splayed = id === 'brine' || id === 'ori'
    if (tipped) {
      // The lantern floats just beyond the railing, tethered to two dark leaves.
      for (const side of [-1,1]) {
        shape(base, 0x276c5d, side*.29,.063,side*.12,.54,.038,.39,0,0,side*.66)
        beam(gilt, [side*.29,.09,side*.12],[side*.7,.09,.15],.011)
      }
      shape(reed, jade, 0,.38,0,.18,.65,.2)
      for (let j=0;j<8;j++) {
        const t=j*tau/8
        shape(petal,j%2?0x348769:0x77ac7f,0,.29,0,.14,.52,.065,-1.13,0,t)
      }
    } else {
      const legs = splayed ? 3 : 4
      for (let j=0;j<legs;j++) {
        const t = (j+.5)*tau/legs, x = Math.sin(t), z = Math.cos(t)
        const r = splayed ? .14 : .31
        const top = [r*x,.785,r*z]
        beam(j%2 ? heart : wood,[.43*x,.035,.43*z],top,splayed ? .063 : .074)
        shape(flute,brass,.426*x,.084,.426*z,.089,.115,.089)
        beam(brass,[.41*x,.15,.41*z],[.41*x,.195,.41*z],.076)
        beam(wood,[.405*x,.2,.405*z],[0,.29,0],.032)
      }
      disk(heart,.37,splayed ? .328 : .412,.046)
      band(brass,.36,splayed ? .324 : .408)
      if (!splayed) {
        shape(flute,ink,0,.585,0,.35,.43,.35)
        band(brass,.429,.35)
        for (let j=0;j<8;j++) {
          const t = j*pi/4
          shape(bead,j%2?hue:gilt,.329*Math.sin(t),.56,.329*Math.cos(t),.039,.106,.039,0,0,t,.23)
        }
      }
    }
    disk(heart,.754,.482,.077)
    disk(brass,.793,.514,.049)
    disk(wood,.839,.525,.064)
    band(gilt,.86,.513,.13)
    disk(ink,.88,.49,.019)
    band(hue,.894,.428,.39)

    if (id === 'marlow') {
      // Ebony wind lyre with a swept neck, graduated strings and tuning pins.
      round(wood,0,1.014,0,.313,.139,.098)
      round(gilt,0,1.04,.069,.23,.089,.045)
      beam(wood,[-.18,1,0],[-.359,1.488,0],.041)
      beam(brass,[.188,1,0],[.32,1.655,0],.04)
      shape(arc,wood,0,0,0,1,1,1)
      for (const s of [-1,1]) dot(gilt,s*.34,s<0?1.49:1.645,0,.06,.56)
      for (let j=-3;j<=3;j++) {
        const u=j*.061,y=1.521+u*.424
        turn(3,u,1.12,0)
        beam(j%2?gilt:paper,[u,1.073,.014],[u,y,.014],.008,false,.55)
        bind()
        dot(brass,u,y,.028,.023)
      }
      halo(brass,0,1.055,.114,.065)
      dot(hue,0,1.055,.123,.048,.98)
    } else if (id === 'fia') {
      // The star is suspended between a two-tone crescent and its pivot.
      disk(brass,.922,.216,.04)
      shape(reed,brass,0,1.014,0,.095,.18,.095)
      for (const s of [-1,1]) beam(brass,[0,.935,0],[s*.36,1.339,0],.021)
      turn(2,0,1.335,0)
      halo(brass,0,1.335,0,.347)
      halo(paper,0,1.335,.012,.3,true,.62)
      round(ink,0,1.335,0,.302,.302,.036)
      round(0x696aca,0,1.335,.018,.267,.267,.038,0,0,0,.24)
      shape(crescent,paper,0,1.335,.065,1,1,1,0,0,0,.44)
      for (let j=0;j<12;j++) {
        const t=j*pi/6
        dot(j%3?brass:gilt,.284*Math.cos(t),1.335+.284*Math.sin(t),.039,j%3?.013:.024,.6)
      }
      shape(bead,hue,.082,1.334,.074,.069,.126,.04,0,0,0,1.42)
      shape(bead,gilt,.082,1.334,.074,.114,.024,.02,0,0,0,.86)
      bind()
      for (const s of [-1,1]) dot(gilt,s*.352,1.335,0,.052)
    } else if (id === 'ori') {
      disk(brass,.94,.139,.068)
      beam(brass,[0,.92,0],[0,1.337,0],.042)
      halo(brass,0,1.277,.03,.128)
      turn(2,0,1.317,0)
      for (const [a,b,r,c] of [[-.4,-.27,.052,heart],[-.28,.06,.089,ink],[0,.318,.127,brass],[.288,.374,.145,gilt]]) {
        beam(c,[a,1.326+a*.482,-a*.34],[b,1.326+b*.482,-b*.34],r)
      }
      for (const x of [-.37,-.264,-.117,.04,.27])
        beam(gilt,[x,1.326+x*.482,-x*.34],[x+.032,1.341+x*.482,-x*.34],x<0?.096:.137)
      round(hue,.375,1.505,-.128,.047,.1,.113,.42,0,.31,.72)
      bind()
      // A feather quill above an open, brass-hinged logbook.
      for(const s of [-1,1]){
        box(wood,s*.115,.92,.224,.244,.026,.293,s*.124)
        box(paper,s*.115,.946,.222,.215,.037,.255,s*.129)
        for(let j=0;j<4;j++) box(0xa76e4a,s*.118,.969,.15+j*.041,.135,.004,.009,s*.129)
      }
      round(ink,-.295,.974,-.028,.071,.087,.071)
      beam(gilt,[-.295,1,-.028],[-.416,1.32,-.04],.012,true)
      shape(petal,paper,-.349,1.14,-.04,.053,.227,.017,.378,0,0,.17)
    } else if (id === 'fern') {
      // A real warp and weft, with spools on each side and an inset diamond.
      for (const s of [-1,1]) {
        box(wood,s*.33,1.265,0,.055,.764,.08)
        beam(gilt,[s*.33,.919,.23],[s*.33,1.249,0],.023)
        dot(hue,s*.33,1.673,0,.059,.641)
        shape(base,s>0 ? 0x49ccb2 : 0xf19094,s*.236,.994,.267,.072,.155,.072)
        for (const y of [.923,1.073])shape(base,brass,s*.236,y,.267,.088,.022,.088)
      }
      for (const y of [1.015,1.574]) beam(brass,[-.402,y,0],[.39,y,0],.039)
      for (let j=0;j<11;j++)beam(j%2?hue:paper,[.044*(j-5),1.03,0],[.044*(j-5),1.572,0],.007,false,.36)
      for(let j=0;j<7;j++)box([0x26867a,0xd8eead,0xba7077][j%3],0,1.048+.038*j,.018,.478,.039,.026)
      box(ink,0,1.16,.045,.143,.145,.026,pi/4)
      dot(hue,0,1.16,.073,.054,.67)
      turn(4,0,1.36,0)
      box(gilt,0,1.357,.06,.229,.046,.034,.07)
      bind()
    } else if (id === 'tavi') {
      // Cut amber rotating within a two-ring sundial and a brass meridian.
      disk(brass,.928,.176,.057)
      beam(wood,[0,.94,0],[0,1.135,0],.076)
      const y = 1.352
      halo(ink,0,y,0,.345)
      halo(gilt,0,y,.013,.353,true,.61)
      for (const s of [-1,1]) beam(brass,[0,.937,0],[s*.37,y,0],.021)
      turn(1,0,y,0)
      halo(brass,0,y,0,.229)
      for (let j=0;j<12;j++) {
        const a = j*pi/6, r = j%2 ? .283 : .257
        shape(bead,j%2?brass:gilt,-r*Math.sin(a),y+r*Math.cos(a),0,.035,j%2?.05:.071,.034,a,0,0,.275)
      }
      shape(bead,hue,0,y,0,.16,.16,.105,0,0,0,1.13)
      shape(bead,paper,0,y,0,.135,.135,.121,pi/4,0,0,.89)
      bind()
      shape(ring,gilt,0,y,0,.381,.383,.385,.55,1.21,0,.35)
      for (let j=-2;j<=2;j++) {
        const a=j*.28
        shape(bead,colors[j+2],.337*Math.sin(a),.949,.337*Math.cos(a),.052,.071,.056,0,0,a,.53)
      }
    } else if (id === 'nori') {
      // Two layers of folded paper form a cup around a warm suspended wick.
      disk(jade,.941,.276,.08)
      band(gilt,.984,.28)
      for (let j=0;j<16;j++) {
        const a=j*pi/8, r=j%2?.118:.14
        const x=-Math.sin(a), z=Math.cos(a)
        turn(5,x,0,z)
        const angle=j%2?.392:.889
        const length=j%2?.535:.424
        shape(petal,j%2?hue:0xc15484,x*r,.956,z*r,.113,length,.044,0,angle,-a,.354)
        const tip=[x*(r+length*Math.sin(angle)),.956+length*Math.cos(angle),z*(r+length*Math.sin(angle))]
        beam(gilt,[x*(r+.039),.97,z*(r+.039)],tip,.007,true,.67)
        dot(paper,...tip,.026,.92)
        bind()
      }
      round(0xf8864d,0,1.195,0,.167,.26,.167,0,0,0,.83)
      shape(petal,paper,0,1.24,0,.096,.399,.094,0,0,0,1.71)
      dot(paper,0,1.652,0,.042,1.23)
    } else if (id === 'brine') {
      // The bell is hollow. A narrow return bend meets the sound box.
      disk(brass,.929,.216,.046)
      round(ink,-.075,1.028,-.025,.175,.141,.151)
      dot(hue,-.071,1.051,.142,.055,.77)
      const tilt = .988, y = 1.228, z = -.19
      halo(brass,-.12,1.212,z,.153)
      turn(2,0,y,0)
      shape(bell,brass,0,y,z,1,1,1,0,tilt)
      const face = (d,r,c,glow) => shape(ring,c,0,y+d*Math.cos(tilt),z+d*Math.sin(tilt),r,r,r,0,tilt-pi/2,0,glow)
      face(.404,.341,gilt,.31)
      face(.385,.224,jade,.26)
      face(.293,.129,hue,.56)
      // Gilded ribs taper into the enamel of the resonator.
      const bore = (u,d,r) => [Math.cos(u)*r, y+d*Math.cos(tilt)-Math.sin(u)*r*Math.sin(tilt),
        z+d*Math.sin(tilt)+Math.sin(u)*r*Math.cos(tilt)]
      for (let j=0;j<12;j++) {
        const u=j*pi/6
        beam(j%2 ? brass : gilt,bore(u,.325,.145),bore(u,.392,.256),.008,true,.31)
        dot(j%2 ? hue : jade,...bore(u,.411,.309),.022,.52)
      }
      round(hue,0,y+.021,z+.032,.072,.07,.072,0,0,0,1.29)
      bind()
      for (let j=0;j<6;j++) {
        const a=j*1.015
        shape(bead,j%2?jade:paper,.354*Math.sin(a),.922,.354*Math.cos(a),.049,.043,.092,0,0,a,.28)
      }
    } else {
      // Eight scoops and three valve gauges above a blue enamel trough.
      box(ink,0,.978,0,.824,.129,.298)
      box(jade,0,1.031,0,.784,.048,.256)
      box(brass,0,1.251,-.114,.058,.612,.036)
      const y=1.336
      turn(1,0,y,0)
      for (const z of [-.073,.073]) {
        halo(wood,0,y,z,.27)
        halo(gilt,0,y,z,.232,true,.42)
      }
      for (let j=0;j<8;j++) {
        const a=j*pi/4
        box(brass,-Math.sin(a)*.15,y+Math.cos(a)*.15,0,.028,.294,.036,a)
        box(j%2?jade:alloy,-Math.sin(a)*.289,y+Math.cos(a)*.289,0,.157,.039,.201,a)
      }
      halo(gilt,0,y,.087,.095)
      dot(hue,0,y,.101,.089,.95)
      bind()
      for (let j=-1;j<=1;j++) {
        const x=j*.197
        round(ink,x,1.006,.252,.089,.089,.047)
        halo(brass,x,1.006,.276,.089)
        box(paper,x,1.01,.3,.008,.119,.008,j*.65)
        dot([0x9acafa,hue,0xfeb96a][j+1],x,1.008,.315,.029,.821)
      }
    }
    detail()
    // Fine inlaid scales around the dial, legible at arm's length.
    for (let j=0;j<(low?16:32);j++) {
      const a = j*tau/(low?16:32)
      box(j%4?brass:gilt,.46*Math.sin(a),.895,.46*Math.cos(a),j%4?.009:.024,.007,j%4?.04:.06,0,0,a)
    }
    band(brass,.802,.517)
    band(brass,.729,.465)
    for (let j=0;j<8;j++) {
      const a=j*pi/4
      dot(j%2?gilt:hue,.52*Math.sin(a),.834,.52*Math.cos(a),.034,.39)
    }
  })
}

function workshopFinish(time, pulse) {
  const finish = new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x403425 })
  finish.onBeforeCompile = shader => {
    shader.uniforms.shopTime = time
    shader.uniforms.reading = pulse
    shader.vertexShader = `
      uniform float shopTime;
      uniform float reading;
      attribute vec4 hinge;
      attribute float gleam;
      varying float vGlint;
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      float part = hinge.w;
      float turn = part == 1.0 ? shopTime * 0.49 + 4.0 * reading :
                   part == 2.0 ? sin(shopTime * 0.62) * (0.21 + 0.37 * reading) : 0.0;
      mat2 axis = mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
      if (part == 1.0) objectNormal.xy = axis * objectNormal.xy;
      if (part == 2.0) objectNormal.xz = axis * objectNormal.xz;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 rest = transformed - hinge.xyz;
      if (part == 1.0) transformed.xy = axis * rest.xy + hinge.xy;
      if (part == 2.0) transformed.xz = axis * rest.xz + hinge.xz;
      if (part == 3.0) transformed.x += sin(shopTime * 25.0 + hinge.x * 57.0) * reading *
        max(0.0, sin((position.y - 1.073) * 6.3)) * 0.014;
      if (part == 4.0) transformed.x += 0.144 * sin(shopTime * 1.7);
      if (part == 5.0) {
        float fold = max(0.0, position.y - 0.96) * reading;
        transformed.xz += hinge.xz * fold * 0.45;
        transformed.y -= fold * 0.2;
      }
      vGlint = gleam * (0.58 + 0.82 * reading);
    `)
    shader.fragmentShader = 'varying float vGlint;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += vGlint * vColor.rgb;
      `)
  }
  return finish
}

export function artisanTables(group, low) {
  const kit = stationKit(low)
  const time = { value: 0 }, pulse = { value: 0 }
  const material = workshopFinish(time, pulse)
  const booths = new Map()
  let shown
  function prepare(site) {
    const k = keeperFor(site)
    if (k?.home !== site || booths.has(k)) return
    const desk = stations.get(k)
    const mesh = new T.Mesh(kit(k), material)
    mesh.name = desk.en
    mesh.position.set(desk.x, desk.y + .015, desk.z)
    mesh.rotation.y = desk.yaw
    mesh.receiveShadow = true
    mesh.visible = false
    group.add(mesh)
    booths.set(k, mesh)
    return desk.solid
  }
  function update(keeper, eye, clock, strength) {
    const mesh = keeper && booths.get(keeper)
    if (shown !== mesh) {
      if (shown) shown.visible = false
      shown = mesh
    }
    if (!mesh) return
    const d = mesh.position.distanceToSquared(eye)
    mesh.visible = d < 56 * 56
    if (!mesh.visible) return
    const g = mesh.geometry
    g.setDrawRange(0, d < 18 * 18 ? g.index.count : g.userData.outline)
    time.value = clock
    pulse.value = strength
  }
  return { prepare, update }
}
