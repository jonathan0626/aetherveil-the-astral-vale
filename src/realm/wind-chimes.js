import * as T from 'three'
import { workshop } from './frontiers.js'
import { assembleStatic } from './static-batch.js'
import { windBells } from './windweave.js'

const gilt = 0xe5ae54, pale = 0xe7d4ae, enamel = 0x132337, bronze = 0x725136
const pi = Math.PI, hinge = 2.29

function starMedal() {
  const star = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .46 : 1
    const angle = i * pi / 5
    const x = Math.sin(angle) * r, y = Math.cos(angle) * r
    if (i) star.lineTo(x,y)
    else star.moveTo(x,y)
  }
  star.closePath()
  return new T.ExtrudeGeometry(star, { depth: .1, bevelEnabled: false })
}

export function windChimes(site, low) {
  const w = workshop(site,low)
  const { group, solids, stone, light, block, column, gem, form } = w
  group.name = 'Cloudloom · Wind chimes'
  const sides = low ? 12 : 24
  const arch = new T.TorusGeometry(.65,.058,6,sides,pi)
  const star = starMedal()
  const band = new T.CylinderGeometry(1,1,1,sides)
  // Turned bronze lip, hollow underside and a curved enamel shoulder.
  // Everything below the hinge moves as one mesh per bell.
  const shell = new T.LatheGeometry([
    [.36,-.82],[.3,-.73],[.231,-.52],[.12,-.29],[0,-.28],
    [0,-.16],[.112,-.16],[.208,-.21],[.245,-.32],
    [.265,-.52],[.306,-.67],[.397,-.8],[.36,-.82],
  ].reverse().map(([x,y]) => new T.Vector2(x,y)),sides)

  function mount({ dx:x, dz:z, y, hue, order }) {
    const floor = y-site.y
    w.solid(x,z,.73,floor+2.67)
    for (const [height,width,depth,h,color] of [
      [.06,1.54,.91,.18,enamel], [.194,1.42,.81,.09,gilt],
      [.28,1.29,.74,.09,pale], [.535,1.31,.76,.44,enamel],
      [.782,1.43,.82,.068,gilt], [.856,1.51,.88,.08,bronze],
      [.911,1.43,.82,.034,hue],
    ]) form(stone,block,color,x,floor+height,z,width,h,depth)
    for (const sign of [-1,1]) {
      const sx = x+.65*sign
      form(stone,column,bronze,sx,floor+1.37,z,.069,1.06,.069)
      form(stone,column,gilt,sx,floor+1.44,z,.078,.67,.078)
      for (const h of [.99,1.81]) {
        form(stone,column,enamel,sx,floor+h,z,.113,.158,.113)
        form(stone,band,gilt,sx,floor+h,z,.119,.048,.119)
        form(light,gem,hue,sx,floor+h,z+.119,.045,.072,.041)
      }
      // The bright stars stay still and remain readable from either path,
      // independent of quest progress, time of day and colour perception.
      for (let j = 0; j < order; j++) {
        const u = x+.396*(j-(order-1)/2)
        form(light,star,0xffdf8c,u,floor+.53,z+sign*.39,.17,.17,.17,0,sign>0?0:pi)
      }
    }
    form(stone,arch,gilt,x,floor+1.89,z,1)
    form(stone,arch,bronze,x,floor+1.89,z,.863,.863,.69)
    form(stone,column,gilt,x,floor+2.413,z,.051,.29,.051)
    form(stone,gem,enamel,x,floor+2.48,z,.129,.214,.11)
    form(light,gem,hue,x,floor+2.48,z,.088,.161,.145)
    const parts = []
    form(parts,shell,hue,0,0,0,1)
    for (const [h,r,d,c] of [
      [-.09,.039,.2,bronze], [-.178,.144,.05,gilt], [-.327,.249,.028,gilt],
      [-.684,.32,.038,bronze], [-.721,.35,.026,gilt], [-.807,.402,.048,gilt],
      [-.914,.018,.204,gilt],
    ]) form(parts,band,c,0,h,0,r,d,r)
    form(parts,gem,gilt,0,-1.018,0,.098,.112,.098)
    form(parts,gem,hue,0,-1.13,0,.078,.143,.027)
    for (let i = 0; i < 10; i++) {
      const a = i * pi / 5
      const x = Math.sin(a)*.263, z = Math.cos(a)*.263
      form(parts,gem,gilt,x,-.495,z,.061,.153,.035,0,a)
      form(parts,gem,enamel,x,-.495,z,.041,.097,.047,0,a)
    }
    const mesh = new T.Mesh(assembleStatic(parts),
      new T.MeshLambertMaterial({vertexColors:true,emissive:hue}))
    mesh.name = 'Wind bell ' + order
    mesh.position.set(x,floor+hinge,z)
    group.add(mesh)
    return {mesh,order}
  }

  const bells = windBells.map(mount)
  group.add(new T.Mesh(assembleStatic(stone),new T.MeshLambertMaterial({vertexColors:true})))
  const medals = new T.Mesh(assembleStatic(light),new T.MeshBasicMaterial({vertexColors:true}))
  group.add(medals)
  const moving = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  function update(time,eye,dusk=0,litCount=0) {
    const d2 = (site.x-eye.x)**2 + (site.z-eye.z)**2
    group.visible = d2 < (low?72:107)**2
    if (!group.visible) return
    medals.material.color.setScalar(1.35+.38*dusk)
    for (const {mesh,order} of bells) {
      const lit = litCount >= order
      mesh.material.emissiveIntensity = lit ? 1.32 + .54*dusk : .095+.08*dusk
      mesh.rotation.z = moving && lit ? .19*Math.sin(3.6*time+order*1.6) : 0
    }
  }
  update(0,site)
  return {group,solids,update}
}
