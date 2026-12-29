import { skyRange, soar } from './ecosystem.js'
import { patrolGrid } from './patrol-grid.js'
import { createHabitats } from './habitats.js'
import { assist, earn, tintOf } from './bond.js'
import { wardDuration, perfectWard } from './timing.js'
import { afterchime, hushveil, learned } from './bell-techniques.js'
import {
  fireVolley,
  fireStings,
  nextAttack,
  orbCapacity,
  pursue,
  flyHome,
  prepareWildShot,
} from './attacks.js'
import {
  createWildlife,
  wildlifeDistance,
  isLoomWard,
  advanceBeast,
  resetBeast,
  provoke,
  freezeBeast,
  isArmored,
  sightRange,
  lostTrail,
  outsideTerritory,
  withinWildReach,
} from './wildlife.js'
import { award, stats } from './progression.js'
import { recordMonster } from './achievements.js'
import { bonuses, restock } from './treasure.js'
import { gates, clamp, move, surface } from './valley.js'

export const battleSpells = { frost: 4.5, arc: 6, pulse: 7.5, ward: 8 }
export const delays = { bolt: 0.34, ...battleSpells, roll: 1.35 }
export const spellPower = {
  bolt: 9,
  aimed: 12,
  frost: 22,
  arc: 32,
  chain: 22,
  pulse: 26,
  pulseBonus: 10,
  pulseRadius: 8,
  shatter: 25,
  counter: 40,
}
export const moonPower = {
  brand: 22,
  duration: 5,
  eclipse: 30,
  detonate: 27,
  splash: 18,
  radius: 9,
  heal: 12,
}
const colors = {
  oak: { bolt: 0xffd977, frost: 0x81ebff, arc: 0xc6a2ff, pulse: 0xffcb69, ward: 0x66ffde },
  moon: { bolt: 0xb8cdff, frost: 0x8beaff, arc: 0xda9dff, pulse: 0xb897ff, ward: 0xbba8ff },
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const rig = (p) => ({ x: p.x, y: p.y + 1.68, z: p.z })
const aimVector = (p, pitch) => ({
  x: Math.sin(p.yaw) * Math.cos(pitch),
  y: Math.sin(pitch),
  z: -Math.cos(p.yaw) * Math.cos(pitch),
})
const ahead = (a, v, s) => ({ x: a.x + v.x * s, y: a.y + v.y * s, z: a.z + v.z * s })
const homeOffsets = [
  [0, -16, 3],
  [7, -19, 4],
  [-5.5, -23, 5],
]
const rollDuration = 0.41
const guardTerritory = 68
const epsilon = 1e-9
const countdown = (seconds, dt) => (seconds > dt + epsilon ? seconds - dt : 0)
// The renderer caps frame time at 140 ms. Catch up only during combat,
// never run an unbounded loop on a slow or recently resumed tab.
const combatSteps = (dt) => clamp(Math.ceil(dt * 60 - epsilon), 1, 9)

// Moving hazards remain dangerous after the wind-up until first contact.
export function strikeDelay(e) {
  if (e.kind.duration && e.lunge > 0 && !e.struck) return 0
  return e.charge > 0 ? (1 - e.charge) * e.kind.tell : Infinity
}

// Trace only for a reticle candidate, a shot, or a short projectile step.
// Physical cover uses the same spatial grid as the player, with a point
// rather than the standing player's height for narrow trajectories.
function obstruction(world, x, y, z) {
  if (y < surface(x, z) - 0.01) return true
  if (world.barrier(x, y, z, 0.07, 0.07)) return true
  for (const s of world.nearby(x, z))
    if (
      y > (s.bottom ?? -Infinity) &&
      y < s.top &&
      (x - s.x) ** 2 + (z - s.z) ** 2 <= (s.r + 0.07) ** 2
    )
      return true
  return false
}
function trace(world, a, b) {
  const n = Math.max(1, Math.ceil(distance(a, b) / 0.12))
  for (let i = 1; i <= n; i++) {
    const f = i / n,
      x = a.x + (b.x - a.x) * f,
      y = a.y + (b.y - a.y) * f,
      z = a.z + (b.z - a.z) * f
    if (obstruction(world, x, y, z)) return { x, y, z }
  }
  return null
}
export function guardianHealth(level, boss) {
  // Thirteen aimed bolts for a new mage at the bridge gate. Later regions
  // ramp faster so a forged wand still needs more than one spell rotation.
  return boss ? 448 + level * (92 + 8 * level) : 152 + level * (35 + 3 * level)
}
function enemy(g, i, level) {
  const [dx, dz, dy] = homeOffsets[i]
  const maxHp = guardianHealth(level, i === 2)
  const home = { x: g.x + dx, y: g.y + dy + (g.id === 'gale' && i === 2 ? 1.5 : 0), z: g.z + dz }
  return {
    gate: g,
    index: i,
    boss: i === 2,
    minLift: i === 2 ? (g.id === 'gale' ? 5.4 : 3.85) : 2.35,
    ...home,
    home,
    level,
    maxHp,
    hp: maxHp,
    alive: true,
    hit: 0,
    frozen: 0,
    freezeReady: 0,
    charge: 0,
    timer: 0,
    remaining: 0,
    enraged: false,
    lost: 0,
    returning: false,
  }
}
export function combat(
  world,
  settings,
  signal = () => {},
  emit = () => {},
  random = Math.random,
  monster = () => {},
) {
  const enemies = gates.flatMap((g) => homeOffsets.map((_, k) => enemy(g, k, g.rank - 1)))
  const wildlife = createWildlife()
  const patrols = patrolGrid(enemies, wildlife, wildlifeDistance(false) + 8, skyRange(false) + 9)
  const { targets } = patrols
  const habitats = createHabitats(settings)
  const orbs = Array.from({ length: orbCapacity }, () => ({ alive: false }))
  const cooldown = { bolt: 0, frost: 0, arc: 0, pulse: 0, ward: 0, roll: 0 }
  const startPosition = {}
  const intermediate = {}
  let steered = null
  let tickLength = 0
  const battle = {
    enemies,
    wildlife,
    patrols,
    habitats,
    hunter: null,
    orbs,
    charge: 0,
    sunshield: 0,
    parry: false,
    hushReady: false,
    echo: null,
    wardWand: null,
    wardHeal: 0,
    brand: null,
    brandTime: 0,
    strike: null,

    cooldown,
    active: null,
    focus: null,
    hp: 100,
    tonicReadyAt: 0,
    power: 0,
    ward: 0,
    immune: 0,
    grace: 0,
    roll: 0,
    hurt: 0,
    marked: 0,
    won: 0,
    time: 0,
    cast,
    reset,
    update,
    dodge,
    steer,
    findTarget,
  }
  let nextTrace = 0,
    lastCandidate = null,
    counterBonus = 0,
    angle = 0,
    direction = 0,
    lastDamage = 0
  function reset(grace = 2.6) {
    steered = null
    for (const e of enemies)
      Object.assign(e, e.home, {
        idleYaw: undefined,
        glide: null,
        activity: null,
        roost: false,
        frozen: 0,
        freezeReady: 0,
        alive: true,
        hp: e.maxHp,
        hit: 0,
        charge: 0,
        timer: 0,
        remaining: 0,
        enraged: false,
        lost: 0,
        returning: false,
      })
    for (const e of wildlife) if (e.alive) resetBeast(e)
    for (const o of orbs) o.alive = false
    Object.assign(battle, {
      active: null,
      hunter: null,
      charge: 0,
      sunshield: 0,
      parry: false,
      hushReady: false,
      echo: null,
      wardWand: null,
      wardHeal: 0,
      brand: null,
      brandTime: 0,
      strike: null,
      hp: 100,
      tonicReadyAt: 0,
      ward: 0,
      immune: 0,
      grace,
      roll: 0,
      hurt: 0,
      marked: 0,
      focus: null,
      won: 0,
    })
    nextTrace = 0
    lastCandidate = null
    for (const key in cooldown) cooldown[key] = 0
  }
  // A withdrawn guard is still alive. It cannot shoot from outside its
  // territory or be farmed while returning. Other hostiles keep fighting.
  function withdraw(e) {
    e.returning = true
    e.charge = e.remaining = e.hit = e.frozen = e.lost = 0
    e.timer = 1.84 + e.index * 0.89
    if (battle.brand === e) clearBrand()
    for (const orb of orbs) if (orb.source === e) orb.alive = false
  }

  function start(g, p) {
    battle.active = g
    // One nearby voice answers for the formation, even if three guards wake.
    let closest
    for (const e of enemies) {
      if (e.gate !== g) continue
      e.idleYaw = undefined
      e.glide = e.activity = null
      e.roost = false
      e.timer = 1.84 + e.index * 0.89
      if (e.alive && !e.returning && (!closest || distance(e, p) < distance(closest, p)))
        closest = e
    }
    if (closest) monster('aggro', closest)
    signal('engage', g)
  }
  function eligible(e, p) {
    if (e.ground && isLoomWard(e)) return false
    if (!e.alive || e.returning || (e.ground && (e.arrival || habitats.safe))) return false
    if (battle.active) return !e.ground && e.gate === battle.active
    return !e.ground || withinWildReach(e, p)
  }
  function findTarget(p, aim = false, touch = false) {
    const eye = rig(p)
    // Chase camera looks slightly downward, from above and behind the rider.
    const third = p.third && !aim
    const ray = aimVector(p, third ? clamp(p.pitch - 0.18, -1.25, 1.07) : p.pitch)
    if (third) eye.y += 0.72
    if (battle.won) return null
    let nearest = Infinity,
      best = null
    for (const e of targets) {
      if (!eligible(e, p)) continue
      const x = e.x - eye.x,
        y = e.y - eye.y,
        z = e.z - eye.z
      const t = x * ray.x + y * ray.y + z * ray.z
      if (t <= 0 || t > 43) continue
      const d2 = Math.max(0, x * x + y * y + z * z - t * t)
      const radius =
        (e.boss ? 2 : e.ground && third ? 1.54 : 1.28) + t * (touch ? 0.058 : aim ? 0.021 : 0.009)
      const score = d2 / (radius * radius) + t * 0.0004
      if (d2 < radius * radius && score < nearest) {
        nearest = score
        best = e
      }
    }
    return best
  }
  function dodge(p, input = {}) {
    if (cooldown.roll > 0 || battle.roll > 0) return false
    let { forward = 0, right = 0 } = input
    if (Math.hypot(forward, right) < 0.15) forward = 1
    angle = p.yaw + Math.atan2(right, forward)
    direction = Math.sign(right) || 1
    battle.roll = rollDuration
    battle.immune = Math.max(battle.immune, 0.34)
    cooldown.roll = delays.roll
    signal('roll')
    return true
  }
  // Feed a world-space roll through the normal collision integrator. The
  // direction remains fixed even if the player swivels to track an attacker.
  function steer(p, input, dt) {
    steered = p
    startPosition.x = p.x
    startPosition.y = p.y
    startPosition.z = p.z
    if (battle.roll <= 0) {
      input.flightBoost = p.flying ? 1 + stats(settings).flight / 100 : 1
      move(p, input, dt, world)
      return
    }
    // Sample the impulse at 120 Hz, even at low display rates.
    // A single impulse per long frame lets walking drag rob a metre of travel.
    const duration = Math.min(battle.roll, dt)
    const steps = clamp(Math.ceil(duration * 120 - epsilon), 1, 18)
    const step = duration / steps
    const dir = { forward: Math.cos(angle - p.yaw), right: Math.sin(angle - p.yaw), fast: true }
    for (let i = 0; i < steps; i++) {
      const phase = 1 - (battle.roll - step * 0.5) / rollDuration
      const vel = 10 + 13 * Math.sin(phase * Math.PI)
      p.vx = Math.sin(angle) * vel
      p.vz = -Math.cos(angle) * vel
      move(p, dir, step, world)
      battle.roll = countdown(battle.roll, step)
    }
    const progress = 1 - battle.roll / rollDuration
    input.dodge = direction * Math.sin(Math.PI * progress)
    input.turn = direction * (progress * progress * (3 - 2 * progress)) * Math.PI * 2
    if (!battle.roll) {
      p.vx *= 0.26
      p.vz *= 0.26
    }
    if (dt > duration) move(p, input, dt - duration, world)
  }
  const attackBonus = () => stats(settings).attack + (battle.power > 0 ? bonuses.elixir : 0)
  function damage(e, hp, technique = '', assistDamage = 0, castBonus) {
    if (!e.alive) return
    const bonus = castBonus ?? (technique === 'counter' ? counterBonus : attackBonus())
    // Companions scale through their own levels, not the mage's equipment.
    const hit = Math.round((hp * (100 + bonus)) / 100) + assistDamage
    const amount = Math.min(
      e.hp,
      isArmored(e) && technique !== 'counter' ? Math.ceil(hit * 0.5) : hit,
    )
    e.hp -= amount
    if (!battle.strike || battle.strike.time !== battle.time) {
      battle.strike = { time: battle.time, amount, technique }
    } else {
      battle.strike.amount += amount
      if (technique && battle.strike.technique !== 'eclipse') battle.strike.technique = technique
    }
    e.hit = 1
    battle.marked = 0.16
    if (e.hp > 0) {
      if (e.boss && !e.enraged && e.hp <= e.maxHp / 2) {
        e.enraged = true
        e.remaining = 0
        if (!e.frozen) e.timer = 1.15
        e.charge = 0
        emit({ type: 'burst', from: e, to: e, hue: e.gate.hue, hit: true })
        signal('enrage', e)
        monster('enrage', e)
      } else if (amount > 0) monster('hurt', e)
      return
    }
    e.alive = false
    monster('death', e)
    if (battle.brand === e) clearBrand()
    if (battle.focus === e) battle.focus = null
    if (battle.hunter === e) battle.hunter = null
    if (settings.progress) {
      recordMonster(settings, e, true)
      const reward = award(settings, e, random)
      if (reward) {
        reward.bond = earn(settings, e.boss ? 30 : 10)
        signal('reward', reward)
      }
    }
    emit({ type: 'burst', from: e, to: e, hue: e.kind?.hue ?? e.gate.hue, hit: true })
    if (e.ground) {
      e.hunting = false
      e.deadUntil = battle.time + 50
      signal('break')
      return
    }
    if (!enemies.some((other) => other.gate === e.gate && other.alive)) {
      restock(settings, e.gate)
      settings.victories.add(e.gate.id)
      battle.won = 12
      battle.echo = null
      battle.hp = 100
      for (const o of orbs) o.alive = false
      signal('victory', e.gate)
    } else signal('break')
  }
  // A pulse is one radial hit, independent of aim. Only trace candidates
  // inside the sphere and never spend a mark, freeze or companion charge.
  function pulse(p, eye, wand, hue, echo) {
    const radius = spellPower.pulseRadius
    let hit = false
    for (const e of targets) {
      if (battle.won) break
      if (!eligible(e, p)) continue
      const dx = e.x - eye.x,
        dy = e.y - eye.y,
        dz = e.z - eye.z
      if (dx * dx + dy * dy + dz * dz > radius * radius || trace(world, eye, e)) continue
      if (!hit) {
        hit = true
        battle.grace = 0
        signal('impact')
      }
      if (e.ground) provoke(e, monster)
      else if (!battle.active) start(e.gate, p)
      if (echo) damage(e, afterchime.power, 'afterchime', 0, echo.bonus)
      else {
        const primed = wand === 'moon' ? battle.brand === e && battle.brandTime > 0 : e.frozen > 0
        damage(e, spellPower.pulse + (primed ? spellPower.pulseBonus : 0))
      }
    }
    const type = echo ? 'afterchime' : 'pulse'
    emit({ type, from: eye, to: eye, hue, wand, radius, hit })
    if (echo) signal('afterchime')
  }
  function cast(kind, p, aim = false, touch = false) {
    // Both wands share cooldowns by slot. A shield retains the wand that
    // cast it, even if the player changes gear during a volley.
    const wand = settings.gear?.wand === 'moon' ? 'moon' : 'oak'
    if (!Object.hasOwn(colors[wand], kind) || cooldown[kind] > 0 || battle.roll > 0) return false
    cooldown[kind] = delays[kind]
    patrols.refresh(p, battle.active)
    if (kind !== 'ward') habitats.disturb(p)
    const hue = colors[wand][kind]
    signal(kind, hue)
    const eye = rig(p)
    if (kind === 'pulse') {
      if (!battle.won && learned(settings, 'strike'))
        battle.echo = {
          eye,
          wand,
          remaining: afterchime.delay,
          radius: spellPower.pulseRadius,
          bonus: attackBonus(),
        }
      pulse(p, eye, wand, hue)
      return true
    }
    if (kind === 'ward') {
      battle.wardWand = wand
      battle.parry = wand === 'oak'
      battle.hushReady = learned(settings, 'ward')
      if (battle.parry) counterBonus = attackBonus()
      battle.wardHeal = wand === 'moon' ? moonPower.heal : 0
      battle.ward = wardDuration
      emit({ type: 'guard', from: eye, to: eye, hue, hit: true, wand })
      return true
    }
    const ray = aimVector(p, p.third && !aim ? clamp(p.pitch - 0.18, -1.25, 1.07) : p.pitch)
    const from = ahead(eye, ray, 1.1)
    const right = aim ? 0.14 : 0.34
    from.x += Math.cos(p.yaw) * right
    from.z += Math.sin(p.yaw) * right
    from.y -= 0.24
    const target = findTarget(p, aim, touch)
    const point = target || ahead(eye, ray, 50)
    const cover = trace(world, eye, point)
    const hit = target && !cover
    emit({ type: kind, primary: true, from, to: cover || point, hue, hit: !!hit, wand })
    if (!hit) return true
    battle.grace = 0
    signal('impact')
    // Only direct casts count. Resolve the bonus and kill credit in one hit.
    const skill = assist(battle, settings)
    const bonus =
      (skill?.damage ?? 0) + (skill?.execute && target.hp <= target.maxHp * 0.5 ? skill.execute : 0)
    if (bonus) signal('assist', target)
    const tag = bonus ? 'twinStrike' : ''
    if (target.ground) provoke(target, monster)
    else if (!battle.active) start(target.gate, p)
    if (kind === 'bolt') {
      damage(target, aim ? spellPower.aimed : spellPower.bolt, tag, bonus)
    } else if (wand === 'moon') {
      lunarHit(kind, target, tag, bonus, p)
    } else if (kind === 'frost') {
      freeze(target, 3)
      damage(target, spellPower.frost, tag, bonus)
    } else if (kind === 'arc') {
      let last = target
      arcHit(target, spellPower.arc, tag, bonus)
      for (const e of target.ground ? patrols.ground : patrols.sky) {
        if (
          e === target ||
          !eligible(e, p) ||
          (!target.ground && e.gate !== target.gate) ||
          distance(e, last) > 19 ||
          trace(world, last, e)
        )
          continue
        emit({ type: kind, from: last, to: e, hue, hit: true, wand })
        if (e.ground) provoke(e, monster)
        arcHit(e, spellPower.chain)
        last = e
      }
    }
    // Resolve after the player's hit so a new freeze cannot shatter itself.
    if (skill?.freeze && target.alive) freeze(target, skill.freeze)
    if (skill?.splash) splash(target, skill, 'fox', p)
    return true
  }

  function clearBrand() {
    battle.brand = null
    battle.brandTime = 0
  }
  function lunarHit(kind, target, tag, bonus, p) {
    if (kind === 'frost') {
      battle.brand = target
      battle.brandTime = moonPower.duration
      damage(target, moonPower.brand, tag, bonus)
      return
    }
    if (battle.brand !== target) return damage(target, moonPower.eclipse, tag, bonus)
    clearBrand()
    emit({
      type: 'burst',
      from: target,
      to: target,
      hue: colors.moon.arc,
      hit: true,
      wand: 'moon',
      eclipse: true,
      radius: moonPower.radius,
    })
    damage(target, moonPower.eclipse + moonPower.detonate, 'eclipse', bonus)
    splash(target, moonPower, 'moon', p)
  }
  // Each secondary target must be visible from the original impact,
  // even if the direct hit killed the marked enemy.
  function splash(target, skill, source, p) {
    const fox = source === 'fox'
    const hue = fox ? tintOf(settings, 'fox') : colors.moon.arc
    let left = 2
    for (const e of target.ground ? patrols.ground : patrols.sky) {
      if (
        e === target ||
        !eligible(e, p) ||
        (!target.ground && e.gate !== target.gate) ||
        distance(e, target) > skill.radius ||
        trace(world, target, e)
      )
        continue
      if (e.ground) provoke(e, monster)
      emit({ type: 'arc', from: target, to: e, hue, hit: true, wand: fox ? null : 'moon' })
      if (fox) damage(e, 0, 'twinStrike', skill.splash)
      else damage(e, skill.splash)
      if (!--left) break
    }
  }

  function freeze(e, seconds) {
    // An evolved owl can trigger every three bolts. Give the boss time
    // to complete its next wind-up even if the player shatters early.
    if (e.boss) {
      if (battle.time < e.freezeReady) return
      e.freezeReady = battle.time + seconds + 3
    }
    if (e.ground) {
      freezeBeast(e)
      // Shatter can thaw the target before the very next simulation step.
      for (const o of orbs) if (o.source === e && o.windup > 0) o.alive = false
    }
    e.frozen = Math.max(seconds, e.frozen)
    e.charge = e.remaining = 0
    e.timer = 1.5
  }
  function arcHit(e, base, tag = '', bonus = 0) {
    if (e.frozen <= 0) return damage(e, base, tag, bonus)
    e.frozen = 0
    emit({ type: 'burst', from: e, to: e, hue: 0xa1faff, hit: true, shatter: true, wand: 'oak' })
    damage(e, base + spellPower.shatter, 'shatter', bonus)
  }
  function silence(eye) {
    battle.hushReady = false
    cooldown.ward = countdown(cooldown.ward, hushveil.refund)
    const { radius, tint } = hushveil
    // Only airborne projectiles. A telegraphed attack still belongs to its
    // caster, and a bolt behind solid cover can never be swept through it.
    for (const shot of orbs) {
      if (!shot.alive || shot.windup > 0 || distance(eye, shot) > radius) continue
      if (!trace(world, eye, shot)) shot.alive = false
    }
    emit({ type: 'hushveil', from: eye, to: eye, hue: tint, radius, hit: true })
    signal('hushveil')
  }
  function receive(source, amount, point, contact = tickLength, eye = point) {
    if (source?.ground && habitats.safe) return
    // These three windows tick down after collision resolution. Sample
    // them when the projectile reaches the player, not at frame end.
    const ward = battle.ward - contact
    if (ward > 0 || battle.sunshield > contact) {
      const wand = ward > 0 ? battle.wardWand : null
      emit({
        type: 'guard',
        from: point,
        to: point,
        hue: wand ? colors[wand].ward : tintOf(settings, 'ray'),
        hit: true,
        wand,
      })
      signal('block')
      if (ward > 0 && battle.wardHeal && battle.hp > 0) {
        battle.hp = Math.min(100, battle.hp + battle.wardHeal)
        battle.wardHeal = 0
      }
      const perfect = ward >= wardDuration - perfectWard - epsilon
      if (perfect && battle.hushReady) silence(eye)
      if (perfect && battle.parry && source?.alive && !trace(world, point, source)) {
        battle.parry = false
        emit({
          type: 'arc',
          from: point,
          to: source,
          hue: colors.oak.ward,
          hit: true,
          reflected: true,
          wand,
        })
        damage(source, spellPower.counter, 'counter')
      }
      return
    }
    if (battle.immune > contact || battle.grace || battle.hp <= 0) return
    const defense = stats(settings).defense
    battle.hp = Math.max(0, battle.hp - Math.round((amount * (100 - defense)) / 100))
    battle.hurt = 0.45
    battle.immune = 0.46 + contact
    lastDamage = battle.time
    if (!battle.hp) {
      battle.power = 0
      battle.echo = null
      signal('defeat', battle.active)
    } else signal('hurt')
  }
  function slash(e, hit, eye) {
    emit({ type: 'cleave', from: e, to: eye, hue: e.kind.hue ?? e.gate.hue, hit })
    signal('cleave')
    if (hit) receive(e, e.kind.power, eye)
  }
  function launch(e) {
    monster('attack', e)
    signal('launch')
  }
  function countershot(e, eye, volley = false) {
    if (!volley) return prepareWildShot(orbs, e, eye)
    if (fireStings(orbs, e)) launch(e)
  }
  function update(p, dt, aim = false, touch = false) {
    patrols.refresh(p, battle.active)
    habitats.update(p, dt)
    battle.aim = aim
    const moving = steered === p
    steered = null
    const steps = battle.active || battle.hunter || battle.immune ? combatSteps(dt) : 1
    tickLength = dt / steps
    for (let i = 1; i <= steps; i++) {
      const last = i === steps
      let pilot = p
      if (moving && !last) {
        // steer() has already integrated this frame. Sweep the player
        // through each encounter rather than teleporting to the endpoint.
        pilot = intermediate
        const f = i / steps
        pilot.x = startPosition.x + (p.x - startPosition.x) * f
        pilot.y = startPosition.y + (p.y - startPosition.y) * f
        pilot.z = startPosition.z + (p.z - startPosition.z) * f
        pilot.vx = p.vx
        pilot.vz = p.vz
      }
      advance(pilot, tickLength, aim, touch, last, dt)
      battle.immune = countdown(battle.immune, tickLength)
      battle.sunshield = countdown(battle.sunshield, tickLength)
      battle.ward = countdown(battle.ward, tickLength)
      if (battle.wardWand && !battle.ward) {
        battle.wardWand = null
        battle.wardHeal = 0
        battle.parry = false
        battle.hushReady = false
      }
      if (!battle.hp) return
    }
  }
  function advance(p, dt, aim, touch, last, frameTime) {
    battle.time += dt
    for (const k in cooldown) cooldown[k] = countdown(cooldown[k], dt)
    for (const k of ['grace', 'hurt', 'marked', 'power']) battle[k] = countdown(battle[k], dt)
    if (battle.brand) {
      battle.brandTime = countdown(battle.brandTime, dt)
      if (settings.gear?.wand !== 'moon' || battle.brandTime <= 0) clearBrand()
    }
    const eye = rig(p)
    // Anchor to the original position. The mage can roll away and lure
    // pursuing enemies into the second strike, even if the first missed.
    const echo = battle.echo
    if (echo) {
      echo.remaining = countdown(echo.remaining, dt)
      if (!echo.remaining) {
        battle.echo = null
        pulse(p, echo.eye, echo.wand, afterchime.tint, echo)
      }
    }
    if (battle.won > 0) {
      battle.focus = null
      battle.won = countdown(battle.won, dt)
      if (!battle.won) reset(3)
      return
    }
    if (!battle.active) {
      for (const g of gates) {
        if (
          Math.hypot(p.x - g.x, p.z - g.z + 12, p.y - g.y) < 25 &&
          patrols.sky.some((e) => e.gate === g && e.alive && !e.returning)
        ) {
          start(g, p)
          break
        }
      }
    }
    const time = battle.time
    for (const o of orbs) o.fresh = !o.alive
    const previous = battle.hunter
    battle.hunter = null
    let soonest = Infinity
    for (const e of patrols.ground) {
      const distant = !e.hunting && !e.returning && (p.x - e.x) ** 2 + (p.z - e.z) ** 2 > 64 ** 2
      if (distant && !last) continue
      advanceBeast(
        e,
        world,
        p,
        eye,
        time,
        distant ? frameTime : dt,
        !!battle.active || battle.grace > 0 || habitats.safe,
        trace,
        slash,
        countershot,
        monster,
        settings.hour,
        wildlife[e.neighbour],
      )
      if (!battle.hp) return
      if (e.returning && battle.brand === e) clearBrand()
      if (!e.alive || !e.hunting) continue
      // A nearby idle hunter must not mask a longer-range shockwave or pounce.
      const strikeIn = strikeDelay(e)
      if (
        !battle.hunter ||
        strikeIn < soonest ||
        (strikeIn === soonest && distance(e, eye) < distance(battle.hunter, eye))
      ) {
        battle.hunter = e
        soonest = strikeIn
      }
    }
    if (!previous && battle.hunter) signal('engage', battle.hunter.gate)
    for (const e of patrols.sky) {
      if (!e.alive) continue
      if (e.returning) {
        if (flyHome(e, dt, world) && (e.gate !== battle.active || distance(e, eye) < 25))
          e.returning = false
        continue
      }
      if (e.gate !== battle.active) {
        // A fight must not freeze neighbouring flocks. Idle patrols run once
        // per rendered frame, never once per projectile substep.
        if (last && frameTime > 0 && Number.isFinite(settings.hour))
          soar(e, p, world, time, frameTime, settings.hour)
        continue
      }
      // A short sprint or dodge keeps aggro. A sustained separation gives
      // a blocked enemy time to catch up before it gives up the pursuit.
      const gap = distance(e, eye)
      if (lostTrail(e, dt, gap * gap, guardTerritory)) {
        withdraw(e)
        continue
      }
      e.hit = Math.max(0, e.hit - 5 * dt)
      if (e.frozen > 0) {
        e.frozen = countdown(e.frozen, dt)
        continue
      }
      if (battle.grace > 0) continue
      pursue(e, eye, time, dt, world)
      if (outsideTerritory(e, guardTerritory)) {
        withdraw(e)
        continue
      }
      if (gap > sightRange) {
        e.charge = e.remaining = 0
        e.timer = Math.max(1.15, e.timer)
        continue
      }
      e.timer -= dt
      if (e.timer <= epsilon) {
        // A deadline can fall partway through the tick. Keep the unused
        // fraction for both the next volley and the new projectile's age.
        e.shotAge = clamp(-e.timer, 0, dt)
        if (trace(world, e, eye)) e.remaining = 0
        else if (fireVolley(orbs, e, eye, p)) launch(e)
        e.timer = nextAttack(e) - e.shotAge
      }
      // The first charge warns once. Fast follow-ups stay in the same tell.
      const charge = clamp(1 - e.timer / 1.15, 0, 1)
      if (charge && !e.charge && !e.remaining) monster('windup', e)
      e.charge = charge
    }
    if (
      battle.active &&
      !patrols.sky.some((e) => e.gate === battle.active && e.alive && !e.returning)
    ) {
      battle.active = null
      for (const o of orbs) o.alive = false
      signal('escape')
    }
    if (last) {
      const candidate = findTarget(p, aim, touch)
      // Reticle feedback can be throttled. Casts always trace at input time.
      if (candidate !== lastCandidate || time >= nextTrace) {
        battle.focus = candidate && !trace(world, eye, candidate) ? candidate : null
        nextTrace = time + 1 / 20
        lastCandidate = candidate
      }
    }
    for (const o of orbs) {
      if (!o.alive) continue
      let flight = o.fresh ? (o.source.shotAge ?? 0) : dt
      if (o.source?.ground) {
        const e = o.source
        if (e.returning || (o.windup > 0 && (!e.hunting || !e.alive || e.frozen > 0))) {
          o.alive = false
          continue
        }
        if (o.windup > 0) {
          const remaining = o.windup
          o.windup = countdown(remaining, flight)
          if (o.windup > 0) continue
          flight = Math.max(0, flight - remaining)
          launch(e)
        }
      }
      o.life -= flight
      const steps = Math.ceil((flight * Math.hypot(o.vx, o.vy, o.vz)) / 0.12) || 1
      const part = flight / steps
      for (let i = 0; i < steps && o.alive; i++) {
        o.x += (o.vx + o.ax * part * 0.5) * part
        o.y += o.vy * part
        o.z += (o.vz + o.az * part * 0.5) * part
        o.vx += o.ax * part
        o.vz += o.az * part
        if (o.life <= 0 || obstruction(world, o.x, o.y, o.z)) {
          o.alive = false
          break
        }
        const contact = dt - (steps - i - 1) * part
        const reach = battle.ward > contact ? 2.5 : 0.97
        if (Math.hypot(eye.x - o.x, clamp(o.y, p.y + 0.4, eye.y) - o.y, eye.z - o.z) > reach)
          continue
        o.alive = false
        receive(o.source, o.damage, o, contact, eye)
        if (!battle.hp || battle.won) return
      }
    }
    if (time - lastDamage > 6) battle.hp = Math.min(100, battle.hp + dt * 4)
  }
  return battle
}
