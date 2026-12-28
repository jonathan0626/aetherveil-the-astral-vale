import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Group, Texture, Vector3 } from 'three'
import { townsfolk, townsfolkEyes } from '../src/realm/townsfolk.js'
import { mistfen } from '../src/realm/valley.js'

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
      assert.equal(people.length, 5)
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
        else triangles += g.index.count / 3
      }
      assert.equal(materials.size, 1)
      assert.ok(triangles < (low ? 18000 : 39000))
    },
  )
}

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
  assert.equal(
    pip.children.find((o) => o.isSkinnedMesh),
    skin,
  )
  people.length = 0
  update(0.5)
  assert.deepEqual(visible(), [])
})
