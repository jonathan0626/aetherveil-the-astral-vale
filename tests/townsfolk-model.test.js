import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Group, ShaderLib, Texture, Vector3 } from 'three'
import { townsfolk, townsfolkEyes } from '../src/realm/townsfolk.js'
import { mistfen, orchard, moonsail, cloudloom } from '../src/realm/valley.js'
import { habitats } from '../src/realm/habitat-data.js'
import { keepers, keeperById } from '../src/realm/constellations.js'

const camera = new Vector3(0, 1.42, 3)
const actor = (id) => ({ id, x: 0, y: 0, z: 0, yaw: 0, activity: 'rest' })
function street(low) {
  const scene = new Group()
  const residents = townsfolk(scene, new Texture(), low)
  const people = Object.keys(townsfolkEyes).map(actor)
  return {
    scene,
    people,
    update(time = 0, eye = camera, motion = true, speaker) {
      residents.update(people, time, eye, motion, speaker)
      scene.updateMatrixWorld(true)
    },
  }
}

for (const low of [true, false]) {
  test(
    'Residents share the wardrobe material and each use one skinned draw and one shadow on ' +
      (low ? 'low' : 'high'),
    () => {
      const { scene, people, update } = street(low)
      assert.equal(people.length, 21)
      update()
      const materials = new Set()
      let triangles = 0
      for (const root of scene.children) {
        const shapes = root.children.filter((o) => o.isMesh)
        assert.equal(shapes.length, 2)
        const model = shapes.find((m) => m.isSkinnedMesh)
        const { geometry: g, skeleton } = model
        materials.add(model.material)
        assert.ok(root.visible)
        for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
        assert.ok(g.attributes.skinIndex.array.every((i) => i < skeleton.bones.length))
        assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
        assert.ok(g.attributes.skinWeight.array.every((x, i) => x === Number(i % 4 === 0)))
        const bounds = new Box3().setFromObject(model, true)
        assert.ok(bounds.min.y >= 0 && bounds.min.y < 0.008)
        const h = townsfolkEyes[root.name]
        assert.ok(bounds.max.y > h + 0.3 && bounds.max.y < h + 0.5)
        assert.ok(
          Math.abs(root.getObjectByName('Eyes').getWorldPosition(new Vector3()).y - h) < 0.01,
        )
        if (root.name === 'lark') assert.ok(g.index.count / 3 < (low ? 7500 : 15500))
        else if (root.name === 'reed') assert.ok(g.index.count / 3 < (low ? 6000 : 13500))
        else if (root.name === 'bram') assert.ok(g.index.count / 3 < (low ? 6300 : 14600))
        else if (['luma', 'niva', 'sorrel', 'pavo', 'flint', 'iri', 'kestrel'].includes(root.name))
          assert.ok(g.index.count / 3 < (low ? 6800 : 15500), root.name)
        else if (keeperById[root.name])
          assert.ok(g.index.count / 3 < (low ? 6800 : 15500), root.name + ' ' + g.index.count / 3)
        else triangles += g.index.count / 3
      }
      assert.equal(materials.size, 1)
      const shader = { ...ShaderLib.lambert, uniforms: {} }
      const [material] = materials
      material.onBeforeCompile(shader)
      assert.equal(shader.vertexShader.match(/getBoneMatrix\(/g)?.length, 1)
      assert.ok(triangles < (low ? 18000 : 39000))
    },
  )
}

test('The staged spire outfits wind silk and raise a pennant, then lower both on reduced motion', () => {
  const scene = new Group()
  const models = townsfolk(scene, new Texture(), true, true)
  const residents = ['iri', 'kestrel'].map(id => ({ ...actor(id), loom: true, activity: 'work' }))
  assert.ok(residents.every(a => !scene.getObjectByName(a.id)))
  assert.equal(Array.from(models.prepare()).at(-1), 1)
  models.update(residents, 0.63, camera)
  const hand = scene.getObjectByName('iri').getObjectByName('Delivery')
  const flag = scene.getObjectByName('kestrel').getObjectByName('Carry')
  assert.ok(hand.rotation.y > 1.8)
  assert.ok(flag.rotation.x < -1)
  models.update(residents, 1, camera, false)
  assert.equal(Math.abs(hand.rotation.y), 0)
  assert.equal(Math.abs(flag.rotation.x), 0)
})

test('The planted foot stays on its paving stone over a half-step, independent of body size', () => {
  const { scene, people, update } = street(true)
  const foot = new Vector3()
  for (let i = 0; i <= 20; i++) {
    for (const a of people) {
      a.activity = 'walk'
      a.speed = 1.5
      a.z = a.stride = (0.39 * (i / 20) * townsfolkEyes[a.id]) / 1.26
    }
    update(i * 0.016)
    for (const root of scene.children) {
      root.getObjectByName('Ankle').getWorldPosition(foot)
      assert.ok(Math.abs(foot.z - 0.195 * root.scale.x) < 0.001)
      assert.ok(Math.abs(foot.y - 0.078 * root.scale.x) < 0.001)
    }
  }
})

test('A moving resident can work, greet, look at a passer-by and hold a reduced-motion pose', () => {
  const { scene, people, update } = street(false)
  for (const a of people)
    Object.assign(a, { activity: 'work', greeting: 1, lookX: 0.75, lookY: 1.52, lookZ: 1 })
  update(0.6)
  for (const root of scene.children) {
    assert.ok(root.getObjectByName('Face').rotation.y > 0.5)
    assert.ok(root.getObjectByName('Greeting').rotation.z < -1)
  }
  update(1, camera, false)
  const poses = []
  scene.traverse((o) => {
    if (o.isBone) poses.push(o.matrixWorld.clone())
  })
  for (const a of people) Object.assign(a, { greeting: 0, activity: 'walk', stride: 2, speed: 1 })
  update(4, camera, false)
  scene.traverse((o) => {
    if (o.isBone) assert.ok(o.matrixWorld.equals(poses.shift()))
  })
})

test('Reed lifts the pipe to the bill, then lowers it on greeting or reduced motion', () => {
  const { scene, people, update } = street(true)
  const ranger = people.find((a) => a.id === 'reed')
  const root = scene.getObjectByName('reed')
  function gap() {
    const mouthpiece = root.getObjectByName('Delivery').localToWorld(new Vector3(0, 0.31, 0))
    const bill = root.getObjectByName('Face').localToWorld(new Vector3(0, -0.132, 0.493))
    return mouthpiece.distanceTo(bill)
  }
  ranger.activity = 'work'
  ranger.whistle = 1
  update(1)
  assert.ok(gap() < 0.004)
  update(1, camera, false)
  assert.ok(gap() > 0.3)
  ranger.lookX = 0.5
  ranger.lookZ = 1
  update(1)
  assert.ok(gap() > 0.3)
})

test('Bram tips the fruit basket only at feeding time, then greets the player safely', () => {
  const { scene, people, update } = street(true)
  const bram = people.find((a) => a.id === 'bram')
  const hand = scene.getObjectByName('bram').getObjectByName('Delivery')
  const upright = () => new Vector3(0, 1, 0).transformDirection(hand.matrixWorld)
  Object.assign(bram, { x: orchard.x - 11, y: orchard.y, z: orchard.z + 4.5, activity: 'work' })
  const eye = new Vector3(bram.x, bram.y + 1.5, bram.z + 3)
  update(1, eye)
  assert.ok(upright().y > 0.98)
  bram.pour = 1
  update(2, eye)
  assert.ok(upright().z > 0.9)
  update(2, eye, false)
  assert.ok(upright().y > 0.98)
  bram.talking = true
  update(3, eye)
  assert.ok(upright().y > 0.98)
  bram.talking = false
  bram.x = eye.x = orchard.x + 9
  update(4, eye)
  assert.ok(upright().y > 0.98)
})

test('A sleeping or distant traveller is hidden. A close-up shows only its speaker.', () => {
  const { scene, people, update } = street(false)
  const visible = () => scene.children.filter((r) => r.visible).map((r) => r.name)
  update()
  const pip = scene.getObjectByName('pip')
  const skin = pip.children.find((o) => o.isSkinnedMesh)
  update(0.1, camera, true, 'pip')
  assert.deepEqual(visible(), ['pip'])
  update(0.2, new Vector3(0, 1, 46))
  assert.deepEqual(visible(), [])
  const face = pip.getObjectByName('Face')
  const hiddenPose = face.matrixWorld.clone()
  face.position.x += 0.1
  update(0.3, new Vector3(0, 1, 43))
  assert.deepEqual(visible(), [])
  assert.ok(face.matrixWorld.equals(hiddenPose), 'skip hidden bone transforms')
  people[1].activity = 'sleep'
  people[3].x = 1050
  people[3].z = -915
  const ranger = people.find((a) => a.id === 'reed')
  const { x, y, z } = mistfen
  Object.assign(ranger, { x, y, z })
  Object.assign(people[5], { x: orchard.x, y: orchard.y, z: orchard.z })
  Object.assign(people[6], { x: moonsail.x, y: moonsail.y, z: moonsail.z })
  for (const { home, wardens } of habitats)
    for (const id of wardens)
      Object.assign(people.find((a) => a.id === id), { x: home.x, y: home.y, z: home.z })
  for (const { id, home } of keepers)
    Object.assign(people.find(a => a.id === id), { x: home.x, y: home.y, z: home.z })
  for (const id of ['iri', 'kestrel'])
    Object.assign(people.find(a => a.id === id), { x: cloudloom.x, y: cloudloom.y, z: cloudloom.z })
  update(0.4, camera)
  assert.deepEqual(visible(), ['pip', 'wick'])
  assert.ok(!face.matrixWorld.equals(hiddenPose), 'refresh bones on the first visible frame')
  update(0.5, new Vector3(1050, 1.5, -911))
  assert.deepEqual(visible(), ['lark'])
  update(0.6, new Vector3(x, y + 1.5, z + 3))
  assert.deepEqual(visible(), ['reed'])
  ranger.activity = 'sleep'
  update(0.7, new Vector3(x, y + 1.5, z + 3))
  assert.deepEqual(visible(), [])
  update(0.8, new Vector3(orchard.x, orchard.y + 1.5, orchard.z + 3))
  assert.deepEqual(visible(), ['bram'])
  assert.equal(
    pip.children.find((o) => o.isSkinnedMesh),
    skin,
  )
  update(0.9, new Vector3(moonsail.x, moonsail.y + 2, moonsail.z + 2))
  assert.deepEqual(visible(), ['luma'])
  for (const { home, wardens } of habitats) {
    const eye = new Vector3(home.x, home.y + 1.6, home.z + 3)
    update(1, eye)
    assert.deepEqual(visible(), wardens)
    update(1.1, eye, true, wardens[0])
    assert.deepEqual(visible(), [wardens[0]])
  }
  for (const { id, home } of keepers) {
    update(0.7, new Vector3(home.x, home.y + 1.6, home.z + 3))
    assert.deepEqual(visible(), [id])
  }
  update(1.2, new Vector3(cloudloom.x, cloudloom.y + 1.6, cloudloom.z + 3))
  assert.deepEqual(visible(), ['iri', 'kestrel'])
  people.length = 0
  update(0.5)
  assert.deepEqual(visible(), [])
})
