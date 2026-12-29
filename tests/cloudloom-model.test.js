import test from 'node:test'
import assert from 'node:assert/strict'
import { ShaderLib, Texture } from 'three'
import { cloudloomSpire } from '../src/realm/cloudloom-art.js'

const site = { id: 'cloudloom', en: 'Cloudloom Spire', x: 1980, y: 98, z: 180, hue: 0x74e8de }

test('Cloudloom keeps the quest courtyard and a walkable aisle through both arcades', () => {
  const {solids,lintels} = cloudloomSpire(site,false)
  const columns = solids.filter(s => s.bottom === undefined)
  assert.equal(columns.length,8)
  for (const s of columns) {
    assert.ok(Math.abs(s.x-site.x)-s.r > 3.45)
    assert.ok(s.z+s.r < site.z-10)
    assert.ok(s.top > site.y+8)
  }
  for (const s of [...solids,...lintels]) {
    if (s.bottom !== undefined) assert.ok(s.bottom >= site.y+4 && s.top>s.bottom)
    assert.ok(s.z+(s.r ?? s.d/2) < site.z-10)
  }
  const roof = lintels.find(box => box.w>30)
  assert.ok(roof && roof.bottom > site.y+8 && roof.top < site.y+10)
  assert.ok(Math.max(...solids.map(s => s.top))>=site.y+35)
})

for (const low of [false,true]) {
  test('Cloudloom keeps static batches and only releases the rays on a completed save, low='+low, () => {
    const {group,update} = cloudloomSpire(site,low)
    const near = () => group.children.filter(m => m.visible).length
    const lookup = name => group.getObjectByName('Cloudloom · '+name)
    const leader = lookup('Wind ray'), mate = lookup('Fledgling')
    assert.equal(leader.visible,false)
    assert.equal(mate.visible,false)
    assert.equal(mate.geometry,leader.geometry)
    assert.equal(mate.material,leader.material)
    const built = new Set(group.children.map(m => m.geometry))
    for (const g of built) {
      assert.ok(g.boundingSphere.radius>0 && Number.isFinite(g.boundingSphere.radius))
      for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
    }
    const positions = new Set()
    for (let t=0;t<64;t++) {
      update(t,site,t%2,true)
      assert.ok(near()<10 && leader.visible && mate.visible)
      for (const ray of [leader,mate]) {
        assert.ok(ray.position.y >= 10)
        assert.ok(Math.abs(ray.position.x)>16 || Math.abs(ray.position.z+16.5)>12)
      }
      positions.add(leader.position.x)
      for (const mesh of group.children) assert.ok(built.has(mesh.geometry))
    }
    assert.ok(positions.size>1)
    update(65,{x:site.x+275,z:site.z},1,true)
    assert.ok(group.visible && near()<=3)
    update(66,{x:site.x+560,z:site.z},0,true)
    assert.equal(group.visible,false)
    update(0,site,0,false)
    assert.ok(group.visible && !leader.visible && !mate.visible)
  })
}

test('Cloudloom sails stay rigged at their edges and the shader shares the quest state', () => {
  const {group,update} = cloudloomSpire(site,false,new Texture())
  const sheet = group.getObjectByName('Cloudloom · Silk')
  const {position,uv} = sheet.geometry.attributes
  for (let i=0;i<position.count;i++) {
    if (uv.getY(i)===1 || uv.getX(i)===1 || uv.getX(i)===0)
      assert.ok(Math.abs(position.getZ(i)+16.5)<1e-4)
  }
  const shader = {...ShaderLib.lambert, uniforms:{}}
  sheet.material.onBeforeCompile(shader)
  assert.match(shader.vertexShader,/transformed.z\+=wind/)
  assert.match(shader.fragmentShader,/outgoingLight=mix/)
  update(10,site,.5,true)
  assert.equal(shader.uniforms.power.value,1)
  update(0,site,.5,false)
  assert.equal(shader.uniforms.power.value,0)
})
