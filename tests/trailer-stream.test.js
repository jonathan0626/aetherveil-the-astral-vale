import test from 'node:test'
import assert from 'node:assert/strict'
import { open } from 'node:fs/promises'
import { serve } from '../scripts/serve.mjs'

test('trailer supports scrubbing without downloading the rest of the film', async t => {
  // Serve the source directly so this test also works before npm run build.
  const root = new URL('../docs/film/', import.meta.url)
  const film = await open(new URL('aetherveil.mp4', root))
  t.after(() => film.close())
  const { size } = await film.stat()
  const { server, url } = await serve(0, root)
  t.after(() => new Promise(resolve => server.close(resolve)))
  const src = url + 'aetherveil.mp4'
  const head = await fetch(src, { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal(head.headers.get('content-type'), 'video/mp4')
  assert.equal(head.headers.get('content-length'), String(size))
  assert.equal(head.headers.get('accept-ranges'), 'bytes')
  assert.equal(head.body, null)

  const requests = [
    ['0-1', 0, 1],
    ['8192-8255', 8192, 8255],
    ['-48', size - 48, size - 1],
    [`${size - 24}-`, size - 24, size - 1],
    [`${size - 24}-${size + 42}`, size - 24, size - 1],
    ['4-19', 4, 19],
  ]
  for (const [range, start, end] of requests) {
    const result = await fetch(src, { headers: { Range: 'bytes=' + range } })
    const length = end - start + 1
    assert.equal(result.status, 206)
    assert.equal(result.headers.get('content-range'), `bytes ${start}-${end}/${size}`)
    assert.equal(result.headers.get('content-length'), String(length))
    const { buffer } = await film.read(Buffer.alloc(length), 0, length, start)
    assert.deepEqual(Buffer.from(await result.arrayBuffer()), buffer)
  }
  for (const range of [`${size}-`, '75-50', '-0']) {
    const invalid = await fetch(src, { headers: { Range: 'bytes=' + range } })
    assert.equal(invalid.status, 416)
    assert.equal(invalid.headers.get('content-range'), `bytes */${size}`)
    assert.equal((await invalid.arrayBuffer()).byteLength, 0)
  }
})
