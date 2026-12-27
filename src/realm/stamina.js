const capacity = 100
const sprintCost = 12
const rollCost = 24
const restDelay = 0.8
const regen = 18
const resume = 30

// A held sprint resumes only after a short walk. Without this threshold
// the last point would toggle the player's speed on every other frame.
export function staminaPool() {
  let value = capacity
  let wait = 0
  let spent = false
  function spend(cost) {
    value = Math.max(0, value - cost)
    if (value < 1e-6) {
      value = 0
      spent = true
    }
    wait = restDelay
  }
  function update(p, input, dt, rolling = false) {
    if (!(dt > 0)) return
    // Broom boost and the Bloom spell have their own speed rules.
    if (!rolling && !p.flying && !p.landing && !input.bloom && input.fast) {
      if (spent) input.fast = false
      else if (p.onGround && Math.hypot(input.forward || 0, input.right || 0) > 0.1) {
        spend(dt * sprintCost)
        return
      }
    }
    const recovery = Math.max(0, dt - wait)
    wait = Math.max(0, wait - dt)
    value = Math.min(capacity, value + recovery * regen)
    if (value >= resume) spent = false
  }
  return {
    update,
    get value() {
      return value
    },
    dodge(attempt) {
      // Cooldown and an already active roll must not charge a second time.
      if (value < rollCost || !attempt()) return false
      spend(rollCost)
      return true
    },
    reset() {
      value = capacity
      wait = 0
      spent = false
    },
  }
}

export function staminaMeter(settings) {
  const pool = staminaPool()
  const meter = document.createElement('div')
  meter.id = 'stamina'
  meter.setAttribute('role', 'meter')
  meter.setAttribute('aria-valuemin', '0')
  meter.setAttribute('aria-valuemax', String(capacity))
  meter.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 16 18">
      <path fill="currentColor" stroke="none" d="M9 1h5L9 7h5L4 17l2-7H2Z"/>
    </svg>
    <span></span><div><i></i></div><b></b>`
  document.getElementById('life').after(meter)
  const label = meter.querySelector('span'),
    fill = meter.querySelector('i'),
    count = meter.querySelector('b'),
    roll = document.getElementById('roll')
  let shown
  function localize() {
    label.textContent = settings.zh ? '體力' : 'Stamina'
    meter.setAttribute('aria-label', label.textContent)
    meter.title = settings.zh
      ? '奔跑每秒消耗 12 點，翻滾消耗 24 點。放慢腳步恢復體力。'
      : 'Sprinting costs 12 per second. A roll costs 24. Slow down to recover.'
  }
  function render() {
    const value = Math.floor(pool.value)
    if (value === shown) return
    shown = value
    count.textContent = String(value)
    meter.setAttribute('aria-valuenow', count.textContent)
    fill.style.transform = 'scaleX(' + value / capacity + ')'
    meter.classList.toggle('low', value < rollCost)
    roll.classList.toggle('tired', value < rollCost)
  }
  localize()
  render()
  return {
    localize,
    get value() {
      return pool.value
    },
    update(p, input, dt, rolling) {
      pool.update(p, input, dt, rolling)
      render()
    },
    dodge(attempt) {
      const ok = pool.dodge(attempt)
      render()
      return ok
    },
    reset() {
      pool.reset()
      render()
    },
  }
}
