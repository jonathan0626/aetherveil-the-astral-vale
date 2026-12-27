import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Group, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { hamlet } from '../src/realm/hamlet.js'
import { hosts } from '../src/realm/journey.js'
import { keepers } from '../src/realm/keepers.js'
import { marketCamera } from '../src/realm/market-camera.js'
import { obstacles, village } from '../src/realm/valley.js'

test('counter portraits keep ears and eyes clear of the stalls and dialogue', () => {
  const frame = marketCamera()
  for (const low of [false, true]) {
    const street = new Scene()
    const town = hamlet(street, null, village, low)
    street.updateMatrixWorld()
    const people = new Group()
    const locals = keepers(people, null, low)
    const world = obstacles([...town.solids, ...locals.solids], town.lintels)
    for (const [i, host] of hosts.entries()) {
      const head = people.children[i].getObjectByName('Eyes').parent
      for (const aspect of [0.43, 1.1, 1.11, 1.6, 2.2]) {
        const { eye, yaw, pitch, fov } = frame(host, aspect)
        assert.equal(eye.speaker, host.id)
        assert.equal(world.blocked(eye.x, eye.y, eye.z), false)
        const cam = new PerspectiveCamera(fov, aspect, 0.055, 500)
        cam.position.copy(eye)
        cam.rotation.set(pitch, -yaw, 0, 'YXZ')
        cam.updateMatrixWorld()
        locals.update(0.32, eye, { ...eye, reply: 'joy', replyAge: 0.32 })
        people.updateMatrixWorld()
        const center = head.getWorldPosition(new Vector3())
        const ray = new Raycaster(
          cam.position, center.clone().sub(cam.position).normalize(), 0, center.distanceTo(cam.position),
        )
        assert.equal(ray.intersectObject(street).length, 0, host.id + ' face is unobstructed')
        const bounds = new Box3()
        const point = new Vector3()
        head.traverse((mesh) => {
          const pos = mesh.geometry.attributes.position
          for (let j = 0; j < pos.count; j++) {
            point.fromBufferAttribute(pos, j).applyMatrix4(mesh.matrixWorld).project(cam)
            bounds.expandByPoint(point)
          }
        })
        const hint = host.id + ' at ' + aspect
        assert.ok(bounds.min.x > -1 && bounds.max.x < 1 && bounds.max.y < 1, hint)
        assert.ok(aspect <= 1.1 ? bounds.min.y > 0.3 : bounds.max.x < -0.08, hint)
      }
    }
  }
})

test('only the current speaker reacts, then settles without moving the perch', () => {
  const people = new Group()
  const locals = keepers(people, null, true)
  const frame = marketCamera()
  function nods(eye) {
    locals.update(0.3, eye, eye)
    return people.children.map((person) => person.getObjectByName('Eyes').parent.rotation.x)
  }
  for (const [i, host] of hosts.entries()) {
    const { eye } = frame(host, 1.6)
    const resting = nods(eye)
    const reply = nods({ ...eye, reply: 'joy', replyAge: 0.3 })
    assert.ok(reply[i] > resting[i])
    for (const j of hosts.keys()) if (i !== j) assert.equal(reply[j], resting[j])
    assert.deepEqual(nods({ ...eye, reply: 'joy', replyAge: 1 }), resting)
    assert.deepEqual(people.children[i].position.toArray(), [host.x, host.y, host.z])
  }
})
