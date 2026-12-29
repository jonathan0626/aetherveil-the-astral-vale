import test from 'node:test'
import assert from 'node:assert/strict'
import { measureEdges, valleyScreen } from '../src/realm/valley-screen.js'

test('one low seam sample limits the screen at every terrain detail level', () => {
  const height = new Float32Array(25).fill(100)
  height[2] = 12
  height[15] = 19
  height[12] = 1
  const tile = {}
  measureEdges(tile, { getY: i => height[i] }, 4)
  assert.deepEqual(tile, { westFloor: 19, northFloor: 12 })
})

test('a complete intervening ridge is required in all four directions', () => {
  const size = 72, stride = 33, origin = 16 * (stride + 1)
  const grid = new Array(stride * stride)
  const geom = { attributes: { position: { getY: () => 10 } } }
  for (const alongX of [false, true]) {
    for (const sign of [-1, 1]) {
      grid.fill(undefined)
      const index = (row, side) => origin + (alongX ? row * stride + side : side * stride + row)
      const eye = alongX ? { x: 900 * sign, z: 36, y: 20 } : { x: 36, z: 900 * sign, y: 20 }
      grid[index(Math.floor(900 * sign / size), 0)] = { geom }
      const row = sign * 8
      for (let j = -3; j <= 3; j++) {
        grid[index(row, j)] = { [alongX ? 'westFloor' : 'northFloor']: 41 }
      }
      const below = valleyScreen(grid, origin, stride, size, 4)
      // The nearest corner has the steepest upward ray. At the ridge it
      // must still be a metre below the 41 m seam.
      assert.ok(Math.abs(below(eye) - (20 + 20 * (900 - 260) / (900 - 576))) < 1e-8)
      assert.equal(below({ ...eye, y: 10.3 }), 0)
      assert.equal(below({ ...eye, y: 160 }), 0)
      // A gap at the edge of the view invalidates the entire result.
      grid[index(row, 2)] = undefined
      assert.equal(below(eye), 0)
      grid[index(row, 2)] = { westFloor: 3, northFloor: 3 }
      assert.equal(below(eye), 0)
    }
  }
})
