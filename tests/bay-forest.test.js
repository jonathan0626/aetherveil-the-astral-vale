import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, PerspectiveCamera, Scene } from 'three'
import { createForest } from '../src/realm/forest.js'
import { farPlane, heightAt, isClear, skyline } from '../src/realm/valley.js'

test('the bay keeps a clear sightline and refreshes groves on jumps, pans and photo zoom', (t) => {
  const original = globalThis.document
  t.after(() => {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  })
  // Only texture painting requires a canvas. Exercise real instance
  // transforms, camera frusta and trunk placement on both presets.
  const context = {
    scale() {},
    beginPath() {},
    fill() {},
    fillRect() {},
    lineTo() {},
    moveTo() {},
    quadraticCurveTo() {},
    stroke() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  const bay = skyline.find((s) => s.id === 'starbay')
  const abbey = skyline.find((s) => s.id === 'carillon')
  for (const low of [true, false]) {
    const scene = new Scene()
    const { update, solids } = createForest(scene, { heightAt, isClear, low })
    for (const { x, z } of solids) {
      if (z < bay.z && z > bay.z - 95) assert.ok(Math.abs(x - bay.x) >= 23)
    }
    const batches = scene.children.filter((m) => m.name.endsWith('· bark'))
    const matrix = new Matrix4()
    function grove(eye) {
      update(0, eye)
      const trunks = new Set()
      for (const mesh of batches)
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          const x = matrix.elements[12],
            z = matrix.elements[14]
          if (Math.hypot(x, z) > 790) trunks.add(x + ',' + z)
        }
      return trunks
    }
    const first = grove(bay),
      next = grove(abbey)
    assert.ok(first.size > 0 && next.size > 0 && first.isDisjointFrom(next))
    assert.deepEqual(grove(bay), first)
    const lens = new PerspectiveCamera(61, 1.6, 0.05, farPlane)
    lens.position.set(bay.x, bay.y + 14, bay.z)
    grove(lens) // The initial shadow pass draws both sides.
    const north = grove(lens)
    lens.rotation.y += Math.PI
    const south = grove(lens)
    assert.ok(north.size > 0 && south.size > 0)
    assert.notDeepEqual(north, south)
    lens.fov = 19
    lens.updateProjectionMatrix()
    assert.ok(grove(lens).isSubsetOf(south))
    lens.fov = 61
    lens.updateProjectionMatrix()
    assert.deepEqual(grove(lens), south)
  }
})
