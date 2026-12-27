import test from 'node:test'
import assert from 'node:assert/strict'
import { postcardPlace, postcardShare } from '../src/realm/postcard.js'
import { gates, halls, sites } from '../src/realm/valley.js'

test('postcards label the camera location in either language, including indoor coordinates', () => {
  for (const site of [...sites, ...gates, ...halls]) {
    const eye = { x: site.x + 2, y: site.y + 1, z: site.z }
    assert.equal(postcardPlace(eye, false, true), site.zh)
    assert.equal(postcardPlace(eye, false, false), site.en)
  }
  assert.equal(postcardPlace({ x: 0, y: 1, z: 12 }, true, true), '星鐘大殿')
  const sky = { x: 0, y: 100, z: 78 }
  assert.equal(postcardPlace(sky, false, false), 'The Astral Vale')
  assert.equal(postcardPlace(sky, false, true), '星穹秘境')
})

test('a postcard offers file sharing only if this exact PNG payload can be shared', async () => {
  const png = new Blob(['proof'], { type: 'image/png' })
  const share = () => assert.fail('preparing a postcard must not open the share sheet')
  const restricted = () => {
    throw new Error('File sharing unavailable')
  }
  for (const nav of [{}, { share }, { share, canShare: () => false }, { share, canShare: restricted }])
    assert.equal(postcardShare(nav, png, 'Starclock Hall', false), null)
  let checked
  const nav = { share, canShare: (data) => (checked = data) }
  const result = postcardShare(nav, png, '星鐘大殿', true)
  assert.equal(checked, result)
  assert.equal(result.files.length, 1)
  assert.equal(result.files[0].type, 'image/png')
  assert.equal(await result.files[0].text(), 'proof')
  assert.equal(result.title, 'AETHERVEIL · 星鐘大殿')
  assert.equal(
    result.text,
    result.title + '\nhttps://jonathan0626.github.io/aetherveil-the-astral-vale/?lang=zh',
  )
  assert.match(postcardShare(nav, png, 'Starclock Hall', false).text, /\?lang=en$/)
})
