import { starSong, postcardURL, sharePostcard } from './bay-score.js'

const glyph = {
  sound: 'M12 4 6 9H3v6h3l6 5zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M12 4 6 9H3v6h3l6 5zM16 10l5 5m0-5-5 5',
  leave: 'M5 5 19 19M5 19 19 5',
  link: 'M9 8 6 8a4 4 0 0 0 0 8h3m6 0h3a4 4 0 0 0 0-8h-3M8 12h8',
  share: 'M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3',
  write: 'M3 21l5-1L21 7l-4-4L4 16zm11-15 4 4M3 21h18',
  undo: 'M8 5 2 11l6 6M2 11h13a6 6 0 0 1 6 6v2',
  play: 'M7 4v16l13-8Z',
  stop: 'M6 6h12v12H6z',
  moon: 'M19 15A9 9 0 0 1 9 4a9 9 0 1 0 10 11ZM17 2v6m-3-3h6',
  tide: 'M2 9q3-3 6 0t6 0 6 0M2 14q3-3 6 0t6 0 6 0M5 19q2-2 5 0t7 0',
  star: 'M12 1c1 8 3 10 11 11-8 1-10 3-11 11-1-8-3-10-11-11 8-1 10-3 11-11ZM19 1v6m-3-3h6',
  day: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
}
const svg = (key) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyph[key] + '"/></svg>'
const colors = ['moon', 'tide', 'star']
const icons = colors.map(svg)
function button(key, id, label) {
  return (
    '<button id="' +
    id +
    '" type="button" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    svg(key) +
    '</button>'
  )
}

export function whaleDesk({ zh, audio, sound, received, unlocked, exit, onCall, sky, toggleSky }) {
  const preview = !exit
  const song = starSong(received, unlocked)
  const root = document.createElement('section')
  const tr = (en, tw) => (zh ? tw : en)
  const $ = (id) => root.querySelector('#' + id)
  const language = zh ? 'zh' : 'en'
  const names = zh ? ['月', '潮', '星'] : ['Moon', 'Tide', 'Star']
  const link = postcardURL(location.href, !zh, received)
  const main = './?lang=' + language
  const full = tr('Full game', '完整遊戲')
  const publicHome = 'https://github.com/jonathan0626/aetherveil-the-astral-vale'
  root.id = 'whaleDesk'
  root.setAttribute('aria-label', tr('Starwhale Bay', '星鯨灣'))
  root.innerHTML = `
   <header>
     <div class="bay-brand"><small>AETHERVEIL</small><h1>${tr('Starwhale Bay', '星鯨灣')}</h1></div>
     <nav>
       ${preview ? '<a id="bayLang" href="' + link + '">' + tr('繁中', 'EN') + '</a>' + button(sky() ? 'day' : 'moon', 'bayLight', tr('Change sky', '切換天色')) : ''}
       ${button('sound', 'baySound', tr('Sound', '音效'))}
       ${preview ? '<a class="bayGilt" href="' + main + '">' + full + ' <span>↗</span></a>' : button('leave', 'bayExit', tr('Back to the valley', '返回山谷'))}
     </nav>
   </header>
   <div class="bay-orbit">
     <div class="bay-phrase" id="bayPhrase"></div>
     <p id="bayMessage" role="status"></p>
     <div id="bayKeys">${icons.map((symbol, i) => '<button type="button" data-tone="' + (i + 1) + '">' + symbol + '<span>' + names[i] + '</span><kbd>' + (i + 1) + '</kbd></button>').join('')}</div>
     <div id="bayTools">
       <button type="button" id="bayListen"></button>
       <button type="button" id="bayWrite"></button>
       <button type="button" id="bayCopy"></button>
       ${preview ? '<a id="bayIdea" href="' + publicHome + '/discussions" rel="noopener" target="_blank">' + tr('Share an idea', '提點子') + ' ↗</a>' : ''}
     </div>
     <input id="bayURL" readonly hidden aria-label="${tr('Copy this link', '複製此連結')}"/>
   </div>
 `
  document.body.append(root)
  const keys = Array.from($('bayKeys').children)
  const phrase = $('bayPhrase')
  const text = $('bayMessage')
  const listen = $('bayListen')
  const copy = $('bayCopy')
  const compose = $('bayWrite')
  const manual = $('bayURL')
  const nativeShare = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches
  copy.innerHTML = nativeShare
    ? svg('share') + tr('Share melody', '分享樂曲')
    : svg('link') + tr('Copy tune link', '複製樂曲連結')
  const controller = new AbortController()
  let pulse = 0,
    remaining = 0,
    pending = 0,
    playing = -1,
    interval = 0,
    voice = sound,
    stored = true
  function setSound() {
    const b = $('baySound')
    b.innerHTML = svg(voice ? 'sound' : 'mute')
    b.setAttribute('aria-pressed', String(voice))
  }
  setSound()
  $('baySound').onclick = () => {
    voice = !voice
    audio.setEnabled(voice)
    if (voice) audio.unlock()
    else audio.stopPreview()
    setSound()
  }
  if (preview)
    $('bayLight').onclick = () => {
      toggleSky()
      $('bayLight').innerHTML = svg(sky() ? 'day' : 'moon')
    }
  else $('bayExit').onclick = exit
  function draw() {
    const heard = song.phase === 'heard',
      writing = song.phase === 'compose'
    root.dataset.verse = song.phase
    text.textContent = !stored
      ? tr('Call heard. Progress could not be saved.', '星鯨已回應。進度未能儲存。')
      : heard
        ? tr('The whale answers. Write a call for a friend.', '星鯨回應了。為朋友譜一段新旋律吧。')
        : writing
          ? tr('Play five notes to make a link.', '彈五個音，編成一段可以分享的旋律。')
          : song.missed
            ? tr('Start again from the first note.', '從第一個音再試一次。')
            : song.custom
              ? tr('Echo the five notes your friend sent.', '跟著朋友留下的五個音彈奏。')
              : song.round
                ? tr('One more phrase. Follow the lights.', '再彈一段，讓星鯨聽見你。')
                : tr('Play the three notes from left to right.', '從左到右，依序彈奏三個音。')
    const pieces = Array.from({ length: writing ? 5 : song.song.length }, (_, i) => {
      const value = song.song[i]
      const piece = document.createElement('span')
      if (value) {
        piece.dataset.tone = value
        piece.innerHTML = icons[+value - 1] + '<b>' + value + '</b>'
        piece.className = i < song.count ? 'sung' : i === song.count ? 'next' : ''
      } else piece.textContent = '◇'
      return piece
    })
    phrase.replaceChildren(...pieces)
    phrase.setAttribute(
      'aria-label',
      song.song
        .split('')
        .map((n) => names[n - 1])
        .join(' · '),
    )
    $('bayKeys').hidden = heard
    compose.hidden = !writing && !heard
    compose.innerHTML = writing
      ? svg('undo') + tr('Undo', '退一音')
      : svg('write') + tr('New melody', '編新曲')
    compose.disabled = writing && !song.count
    copy.hidden = !heard
    if (preview && heard) $('bayLang').href = postcardURL(location.href, !zh, song.song)
    listen.disabled = !song.song
    manual.hidden = true
    playbackLabel()
  }
  function playbackLabel() {
    listen.innerHTML =
      playing < 0 ? svg('play') + tr('Listen', '試聽') : svg('stop') + tr('Stop', '停止')
  }
  function chime(n) {
    pulse = n
    remaining = 0.31
    if (voice) audio.locket(n - 1)
    keys.forEach((b, i) => b.classList.toggle('sounding', n === i + 1))
  }
  function stop() {
    if (playing >= 0) {
      playing = -1
      playbackLabel()
      audio.stopPreview()
    }
    for (const node of phrase.children) node.classList.remove('sounding')
  }
  function press(note) {
    if (song.phase === 'heard') return
    pending = 0
    audio.unlock()
    stop()
    chime(note)
    const result = song.play(note)
    if (result === 'call') stored = onCall() !== false
    if (result === 'call' || result === 'saved') pending = 0.4
    draw()
  }
  keys.forEach((key, i) => (key.onclick = () => press(i + 1)))
  compose.onclick = () => {
    pending = 0
    stop()
    if (song.phase === 'compose') song.undo()
    else song.compose()
    draw()
  }
  listen.onclick = () => {
    if (playing >= 0) {
      stop()
      return
    }
    audio.unlock()
    playing = 0
    pending = interval = 0
    playbackLabel()
  }
  copy.onclick = async () => {
    const melody = song.song
    copy.disabled = true
    const { status, url } = await sharePostcard(navigator, zh, melody, nativeShare)
    copy.disabled = false
    if (!root.isConnected || song.phase !== 'heard' || song.song !== melody || status === 'cancelled')
      return
    manual.hidden = status !== 'manual'
    if (status === 'manual') {
      text.textContent = tr('Copy the selected link to share.', '請手動複製選取的連結。')
      manual.value = url
      manual.focus()
      manual.select()
    } else if (status === 'copied') text.textContent = tr('Tune link copied.', '已複製樂曲連結。')
    else text.textContent = tr('Your melody is ready for a friend.', '樂曲已備妥，等朋友來回應。')
  }
  function keyboard(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
    if (event.key === 'Escape' && exit) {
      event.preventDefault()
      exit()
      return
    }
    if (event.target !== manual && /^[123]$/.test(event.key)) {
      event.preventDefault()
      press(Number(event.key))
    }
  }
  window.addEventListener('keydown', keyboard, { signal: controller.signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        stop()
        pending = 0
        audio.stopPreview()
      }
    },
    { signal: controller.signal },
  )
  draw()
  return {
    update(dt) {
      if (remaining > 0 && (remaining -= dt) <= 0) {
        pulse = 0
        keys.forEach((b) => b.classList.remove('sounding'))
      }
      if (pending > 0 && (pending -= dt) <= 0 && voice) audio.whale()
      if (playing >= 0 && (interval -= dt) <= 0) {
        if (playing >= song.song.length) stop()
        else {
          chime(+song.song[playing])
          Array.from(phrase.children).forEach((node, i) =>
            node.classList.toggle('sounding', i === playing),
          )
          playing++
          interval = 0.54
        }
      }
      return pulse
    },
    get called() {
      return song.arrived
    },
    destroy() {
      controller.abort()
      audio.setEnabled(sound)
      audio.stopPreview()
      root.remove()
    },
  }
}
