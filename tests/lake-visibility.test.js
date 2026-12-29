import test from 'node:test'
import assert from 'node:assert/strict'
import { lakeVisibility } from '../src/realm/lake-visibility.js'

function context() {
  const calls = []
  const gl = {
    calls,
    canvas: new EventTarget(),
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    ANY_SAMPLES_PASSED_CONSERVATIVE: 3,
    isContextLost: () => !!gl.lost,
    createQuery() {
      calls.push('allocate')
      return {}
    },
    deleteQuery() { calls.push('dispose') },
    beginQuery(target) {
      assert.equal(target, gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      calls.push('begin')
    },
    endQuery(target) {
      assert.equal(target, gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      calls.push('end')
    },
    getQueryParameter(query, parameter) {
      if (parameter === gl.QUERY_RESULT_AVAILABLE) return gl.ready
      assert.equal(gl.ready, true, 'never wait for a pending result')
      assert.equal(parameter, gl.QUERY_RESULT)
      calls.push('result')
      return gl.hit
    },
  }
  return gl
}

test('the lake checks its own opaque surface, reusing one non-blocking query', () => {
  const probe = lakeVisibility(), gl = context()
  const next = () => {
    const hidden = probe.blocked(gl)
    probe.begin()
    probe.end()
    probe.end()
    return hidden
  }
  assert.equal(next(), false)
  assert.equal(next(), false, 'draw normally while the GPU is busy')
  assert.deepEqual(gl.calls, ['allocate', 'begin', 'end'])
  gl.ready = true
  for (const hit of [false, 0]) {
    gl.hit = hit
    assert.equal(next(), true)
  }
  for (const hit of [true, 1]) {
    gl.hit = hit
    assert.equal(next(), false, 'a single visible sample restores reflections')
  }
  gl.hit = null
  assert.equal(next(), false, 'a failed read cannot hide the reflection')
  probe.release()
  probe.release()
  assert.equal(gl.calls.filter(k => k === 'allocate').length, 1)
  assert.equal(gl.calls.filter(k => k === 'dispose').length, 1)
  assert.equal(gl.calls.filter(k => k === 'begin').length, 6)
  assert.equal(gl.calls.filter(k => k === 'end').length, 6)
})

test('context loss or a new renderer invalidates a pending occlusion result', () => {
  const probe = lakeVisibility(), first = context(), second = context()
  assert.equal(probe.blocked({}), false)
  probe.begin()
  probe.end()
  probe.blocked(first)
  probe.begin()
  probe.end()
  first.ready = true
  first.hit = false
  first.lost = true
  first.canvas.dispatchEvent(new Event('webglcontextlost'))
  assert.equal(probe.blocked(first), false)
  first.lost = false
  assert.equal(probe.blocked(first), false)
  probe.begin()
  probe.end()
  assert.equal(probe.blocked(second), false)
  probe.release()
  assert.deepEqual(first.calls, ['allocate', 'begin', 'end', 'allocate', 'begin', 'end', 'dispose'])
  assert.deepEqual(second.calls, ['allocate', 'dispose'])
})
