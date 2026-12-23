import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { buildCourt } from '../src/realm/court-interior.js'
import { courtResidents } from '../src/realm/court-people.js'

for (const low of [true, false]) {
  test(
    (low ? 'mobile' : 'high') + ' apse keeps the full dial clear and the meridian seated',
    () => {
      const { group } = buildCourt(null, low)
      group.updateMatrixWorld()
      const ray = new Raycaster()
      const clock = ['rose', 'trim', 'brass'].map((name) =>
        group.getObjectByName('Court · ' + name),
      )
      // Rays entering the dial hit glass; rays on the bevel hit its metal or
      // stone reveal. Sample both sides of every hour from inside the nave.
      const north = new Vector3(0, 0, -1)
      for (let i = 0; i < 24; i++) {
        const a = ((i + 0.5) * Math.PI) / 12
        const cast = (r) => {
          ray.set(new Vector3(r * Math.cos(a), 9.05 + r * Math.sin(a), -14), north)
          return ray.intersectObjects(clock)[0]?.object
        }
        assert.equal(cast(5.13), clock[0])
        assert.ok(clock.slice(1).includes(cast(5.58)))
      }
      const meridian = courtResidents.find(({ id }) => id === 'orrery')
      ray.set(new Vector3(meridian.x, 1.7, meridian.z), new Vector3(0, -1, 0))
      const support = ray.intersectObjects(clock)[0]
      assert.ok(support.point.y > 0.92 && support.point.y < 1)
      // Only floor markings may extend beyond the existing collision radius.
      for (const mesh of clock.slice(1)) {
        const p = mesh.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          const r = Math.hypot(p.getX(i) - meridian.x, p.getZ(i) - meridian.z)
          if (r > meridian.radius && r < 2.5) assert.ok(p.getY(i) < 0.03 || p.getY(i) > 6)
        }
      }
    },
  )
}
