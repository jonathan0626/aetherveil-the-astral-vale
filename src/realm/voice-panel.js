import { calls } from './foe-sound.js'
import { species } from './wildlife.js'
import { icon } from './folio-art.js'

const labels = {
  aggro: ['Alert', '警戒'],
  windup: ['Windup', '蓄力'],
  attack: ['Strike', '出招'],
  hurt: ['Hit', '受傷'],
  enrage: ['Fury', '狂暴'],
  death: ['Fall', '倒下'],
}

export function voiceSequence(entry) {
  const { length } = calls[entry.tag]
  const boss = entry.tag.startsWith('boss:')
  const result = [
    ['aggro', Math.max(540, length * 1000 + 180)],
    ['windup', 570],
    ['attack', 570],
    ['hurt', 340],
  ]
  if (boss) result.push(['enrage', 1080])
  result.push(['death', Math.max(700, (length + 0.3) * 1000, boss ? 1280 : 0)])
  return result
}

// Play one event at a time. A delayed Web Audio unlock must not restart a
// sequence after the reader has switched chapters or chosen another plate.
export function audition(audio, paint, timers = globalThis) {
  let token = 0
  let timer
  let playing
  function stop() {
    token++
    timers.clearTimeout(timer)
    audio.stopPreview()
    playing = undefined
    paint()
  }
  function toggle(entry, direction, part = 'all') {
    const same = playing === part
    stop()
    if (same) return
    const id = token
    const boss = entry.tag.startsWith('boss:')
    const enemy = {
      ground: entry.ground,
      species: entry.id,
      kind: entry.ground ? species[entry.id] : null,
      gate: { id: entry.id },
      boss,
      x: 0,
      y: 0,
      z: -3,
    }
    const steps = voiceSequence(entry).filter(([name]) => part === 'all' || part === name)
    if (!steps.length) return
    playing = part
    async function play(index) {
      const [event, duration] = steps[index]
      enemy.x = direction()
      enemy.enraged = event === 'enrage'
      paint(part, event)
      const ok = await audio.previewMonster(event, enemy)
      if (id !== token) return
      if (!ok) {
        stop()
        paint('unavailable')
        return
      }
      timer = timers.setTimeout(() => {
        if (id !== token) return
        if (index + 1 < steps.length) play(index + 1)
        else stop()
      }, duration)
    }
    play(0)
  }
  return { stop, toggle }
}

export function voicePanel(settings, { audio, toggleSound }) {
  let target, entry, play, slider, status, parts, sound, title
  const tr = (en, zh) => (settings.zh ? zh : en)
  const player = audition(audio, paint)
  let direction = 0

  function paint(active, event) {
    if (!target) return
    const muted = !settings.sound
    const unavailable = active === 'unavailable'
    const running = !!event
    const label = muted ? tr('Sound off', '聲音已關閉') : tr('Play all', '連續試聽')
    title.textContent = unavailable
      ? tr('No audio', '無法播放')
      : running
        ? tr('Stop', '停止')
        : label
    target.classList.toggle('playing', running)
    play.setAttribute('aria-label', running ? tr('Stop', '停止') : label)
    play.disabled = muted
    sound.setAttribute('aria-pressed', String(!muted))
    sound.title = muted
      ? tr('Enable game sound', '開啟遊戲音效')
      : tr('Mute game sound', '關閉遊戲音效')
    sound.setAttribute('aria-label', sound.title)
    for (const button of parts.children) {
      button.disabled = muted
      button.setAttribute('aria-pressed', String(button.dataset.call === event))
    }
    status.textContent = running ? tr(...labels[event]) : title.textContent
  }

  function mount(root, next) {
    player.stop()
    target = root
    entry = next
    root.style.setProperty('--hue', entry.color)
    root.setAttribute('role', 'group')
    root.setAttribute('aria-label', tr('Creature sounds', '怪物音效試聽'))
    root.innerHTML =
      '<button class="voiceMain" id="voicePlay">' +
      '<span class="voiceSeal">' +
      icon('playCall') +
      icon('stopCall') +
      '</span><span class="voiceLabel"></span></button>' +
      '<div class="voiceParts"></div>' +
      '<div class="voiceMix"><button id="voiceSound">' +
      icon('speaker') +
      icon('muted') +
      '</button>' +
      '<label><span>L</span><input type="range" id="voicePan" min="-7" max="7" value="' +
      direction +
      '" aria-label="' +
      tr('Direction of the next call', '下一段聲音的方位') +
      '"><span>R</span></label></div>' +
      '<span class="voiceStatus" role="status"></span>'
    play = root.querySelector('#voicePlay')
    slider = root.querySelector('#voicePan')
    parts = root.querySelector('.voiceParts')
    status = root.querySelector('.voiceStatus')
    title = root.querySelector('.voiceLabel')
    sound = root.querySelector('#voiceSound')
    const pan = () => direction
    function position() {
      direction = slider.valueAsNumber
      slider.setAttribute(
        'aria-valuetext',
        direction === 0
          ? tr('Center', '中央')
          : (direction < 0 ? tr('Left ', '左側 ') : tr('Right ', '右側 ')) + Math.abs(direction),
      )
    }
    position()
    slider.oninput = position
    sound.onclick = () => {
      toggleSound()
      player.stop()
    }
    play.onclick = () => player.toggle(entry, pan)
    for (const [name] of voiceSequence(entry)) {
      const b = document.createElement('button')
      b.dataset.call = name
      b.innerHTML = icon('call' + name) + '<span>' + tr(...labels[name]) + '</span>'
      b.onclick = () => player.toggle(entry, pan, name)
      parts.append(b)
    }
    paint()
  }
  function close() {
    if (!target) return
    player.stop()
    target = undefined
  }
  window.addEventListener('blur', () => {
    if (target) player.stop()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && target) player.stop()
  })
  return { mount, close }
}
