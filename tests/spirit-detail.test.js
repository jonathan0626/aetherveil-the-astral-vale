import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { makers, release } from '../src/realm/familiar.js'
import { lens } from '../src/realm/creature-rig.js'

// Exercise the actual material hook because the custom fox and hare finishes
// wrap it. Both eyes must react to a spell without rebuilding a skinned mesh.
test('all spirit eyes move and constrict in the shared opaque pass', () => {
  const palettes = new Set()
  for (const make of Object.values(makers)) {
    const model = make(true, false)
    const skin = model.root.children.find((o) => o.isSkinnedMesh && !o.material.transparent)
    const { surface, color, skinIndex, position } = skin.geometry.attributes
    const eyes = new Set()
    const palette = new Set()
    const tone = new T.Color()
    for (let i = 0; i < surface.count; i++) {
      if (surface.getZ(i) !== lens) continue
      const joint = skin.skeleton.bones[skinIndex.getX(i)]
      assert.equal(joint.name, 'Eye')
      eyes.add(joint)
      palette.add(tone.fromBufferAttribute(color, i).getHex())
    }
    assert.equal(eyes.size, 2)
    assert.equal(palette.size, 1)
    palettes.add([...palette][0])

    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    skin.material.onBeforeCompile(shader)
    assert.equal(shader.vertexShader.match(/getBoneMatrix\(/g)?.length, 2)
    model.root.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return
      const weights = mesh.geometry.attributes.skinWeight
      assert.ok(weights.array.every((value, i) => i % 4 < 2 || value === 0))
    })
    const gaze = shader.uniforms.gaze.value
    const radius = gaze.z
    const version = position.version
    model.update(0.6, 0.12, { bank: 1 })
    assert.ok(gaze.x > 0)
    model.update(0.6, 0.12, { bank: -1, burst: 1 })
    assert.ok(gaze.x < 0)
    assert.ok(gaze.z > 0 && gaze.z < radius)
    assert.equal(position.version, version)
    release(model)
  }
  assert.equal(palettes.size, Object.keys(makers).length)
})
