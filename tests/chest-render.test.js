import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Color } from 'three'
import { chestArt } from '../src/realm/chest-art.js'
import { obstacles, surface } from '../src/realm/valley.js'
import { chests } from '../src/realm/treasure.js'

const bridge = chests.find((c) => c.id === 'landing')
const boss = chests.find((c) => c.gate)
const far = { x: 999, y: 0, z: 0 }
const victories = new Set()

test('loot clears every occupied grid cell immediately without disturbing adjacent solids', () => {
  const chest = { ...bridge, x: -12, z: 72, y: surface(-12, 72) }
  const wall = { x: -11, z: 73, bottom: chest.y, top: chest.y + 2, r: 0.3 }
  const world = obstacles([wall])
  const scene = new Scene()
  const art = chestArt({ world, scene }, [chest])
  art.update(0, chest, victories)
  const { x, y, z } = chest
  assert.ok(world.blocked(x, y, z))
  assert.ok(world.support(x, y + 2, z, y) > y)
  art.open(chest.id)
  assert.equal(world.blocked(x, y, z), false)
  assert.equal(world.support(x, y + 2, z, y), y)
  for (const dx of [-0.1, 0.1])
    for (const dz of [-0.1, 0.1])
      assert.deepEqual(world.nearby(x + dx, z + dz), [wall])
})

test('the box folds into a short burst, then releases shared resources after the last claim', () => {
  const scene = new Scene()
  const art = chestArt({ world: obstacles([]), scene }, [bridge])
  art.update(0, bridge, victories)
  const meshes = scene.children.slice()
  const resources = new Set(meshes.flatMap((m) => [m, m.geometry, m.material]))
  let disposed = 0
  for (const resource of resources) resource.addEventListener('dispose', () => disposed++)
  assert.ok(meshes.filter((m) => m.visible).length >= 4)
  art.open(bridge.id)
  art.update(0.55, bridge, victories)
  const visible = meshes.filter((m) => m.visible)
  assert.equal(visible.length, 1)
  assert.ok(visible[0].material.isShaderMaterial)
  art.open(bridge.id)
  art.update(0.5, far, victories)
  art.update(0, bridge, victories)
  assert.equal(disposed, resources.size)
  assert.equal(scene.children.length, 0)
})

test('reloading skips claimed models and collisions while keeping boss locks and tier glints', () => {
  const world = obstacles([])
  const scene = new Scene()
  const opened = new Set(chests.filter((c) => c !== boss).map((c) => c.id))
  const art = chestArt({ scene, world, low: true }, chests, opened)
  art.update(0, bridge, victories)
  assert.equal(world.nearby(bridge.x, bridge.z).length, 0)
  art.update(0, boss, victories)
  assert.ok(world.blocked(boss.x, boss.y, boss.z))
  const stars = scene.children.find((m) => m.material.isShaderMaterial)
  const tint = new Color()
  stars.getColorAt(0, tint)
  assert.equal(tint.multiplyScalar(1 / 2.4).getHex(), boss.hue)
  const visible = () => scene.children.filter((m) => m.visible).length
  const locked = visible()
  art.update(0, boss, new Set([boss.gate]))
  assert.equal(visible(), locked - 1)
  const empty = new Scene()
  opened.add(boss.id)
  chestArt({ scene: empty, world: obstacles([]) }, chests, opened).update(0, boss, victories)
  assert.equal(empty.children.length, 0)
})

test('reduced motion removes the claimed instance at once, preserving nearby loot', (t) => {
  const media = globalThis.matchMedia
  t.after(() => {
    if (media) globalThis.matchMedia = media
    else delete globalThis.matchMedia
  })
  globalThis.matchMedia = () => ({ matches: true })
  const scene = new Scene()
  const second = { ...bridge, id: 'second', x: bridge.x + 5 }
  const art = chestArt({ scene, world: obstacles([]) }, [bridge, second])
  art.update(0, bridge, victories)
  const counts = () => scene.children.filter((m) => m.visible).map((m) => m.count)
  const before = counts()
  art.open(bridge.id)
  art.update(0, bridge, victories)
  assert.deepEqual(counts(), before.map((n) => n / 2))
  art.update(1, far, victories)
  art.update(1, bridge, victories)
  assert.deepEqual(counts(), before.map((n) => n / 2))
  art.open(second.id)
  art.update(0, bridge, victories)
  assert.equal(scene.children.length, 0)
})
