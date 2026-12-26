import { readJournal } from './journal.js'
import { journeyName, slotInfo } from './journeys.js'
import { checkpointSite, courtSite } from './checkpoint.js'
import { levelOf } from './progression.js'
import { steps } from './lessons.js'
import { seals, home } from './valley.js'

const $ = (id) => document.getElementById(id)
const number = (entry) => String(entry.number).padStart(2, '0')

function element(tag, text, className) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  return node
}

export function saveMenu(slots, settings, begin, save, views) {
  const say = (en, zh) => (settings.zh ? zh : en)
  const current = (row) => row.key === slots.current
  const slot = (row) => say('Slot ', '存檔 ') + number(row)
  const fallback = (row) => say('Journey ', '旅程 ') + number(row)
  const status = $('saveStatus')
  const menu = $('saveMenu')
  const list = $('saveList')
  const input = $('slotName')
  const editor = $('slotEditor')
  let pending = null
  let paused = false
  let leaving = false
  const help = () =>
    pending?.raw === null
      ? say('Leave blank to use ', '留白將使用「') + input.placeholder + say('.', '」。')
      : say('This only changes the name of this save.', '只會更改名稱，進度與存檔時間會保留。')

  function details(row) {
    if (row.raw === null) return { region: say(courtSite.en, courtSite.zh) }
    const state = readJournal({ getItem: () => row.raw }, 'en')
    const { name, position, preview, savedAt } = slotInfo(row.raw)
    const site = checkpointSite(position) || home
    const region = say(site.en, site.zh)
    const stamp = new Date(savedAt)
    const date =
      stamp.getTime() > 0
        ? stamp.toLocaleString(settings.zh ? 'zh-TW' : 'en-GB', {
            month: settings.zh ? '2-digit' : 'short',
            day: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
        : say('Earlier save', '先前的旅程')
    const stats = [
      'Lv. ' + levelOf(state.progress.xp),
      say('Seals ', '星印 ') + state.found.size + '/' + seals.length,
      say('Spirits ', '星伴 ') + state.friends.size,
    ].join('  ·  ')
    const guide =
      state.lesson < steps.length
        ? say('Guide ', '導引 ') + (state.lesson + 1) + '/' + steps.length
        : ''
    return {
      name: name || fallback(row),
      preview: preview || (current(row) ? views.image : null),
      region,
      date,
      stats,
      guide,
    }
  }

  function picture(row, data, inList = false) {
    const view = element('span', '', 'slotView')
    view.setAttribute('aria-hidden', 'true')
    if (data.preview) {
      const img = element('img')
      img.alt = ''
      img.src = data.preview
      img.onerror = () => img.remove()
      view.append(img)
    }
    view.append(element('b', slot(row)))
    if (!inList || row.raw !== null) view.append(element('span', data.region, 'slotRegion'))
    return view
  }
  function fail() {
    status.textContent = slots.stale
      ? say(
          'Save unavailable or changed in another tab. Reload to check.',
          '無法存取或其他分頁已更新存檔，請重新整理。',
        )
      : say('Save failed. Check browser storage and try again.', '操作失敗，請檢查瀏覽器儲存空間。')
    status.classList.add('error')
  }
  function reload() {
    leaving = true
    location.reload()
  }
  function load(row, text) {
    if (leaving) return
    if (current(row) && row.raw !== null) {
      if (slots.stale) return fail()
      begin()
      return
    }
    if (paused && !save()) return fail()
    if (slots.select(row, settings, text)) reload()
    else fail()
  }
  function prompt(row, panel) {
    pending = row
    $('slotPicker').hidden = true
    $('saveNow').hidden = true
    menu.setAttribute(
      'aria-labelledby',
      panel === 'slotEditor' ? 'editorTitle' : 'slotConfirmTitle',
    )
    $(panel).hidden = false
    status.textContent = ''
    status.classList.remove('error')
    $('panel').scrollTop = 0
  }
  function confirm(row) {
    const data = details(row)
    $('slotConfirm').querySelector('.editView').replaceChildren(picture(row, data))
    $('slotConfirmTitle').textContent = say('Delete ', '刪除') + slot(row) + say('?', '？')
    const name = element('bdi', data.name)
    $('slotConfirmStats').replaceChildren(
      name,
      element('span', data.stats),
      element('span', data.date),
    )
    $('slotConfirmNote').textContent = current(row)
      ? say(
          'This ends your active journey and permanently deletes its progress.',
          '將結束目前旅程，這格的所有進度都會永久刪除。',
        )
      : say(
          'All progress in this slot will be permanently deleted.',
          '這格的所有進度都會永久刪除。',
        )
    prompt(row, 'slotConfirm')
    $('slotCancel').focus()
  }

  function edit(row) {
    const fresh = row.raw === null
    const data = details(row)
    $('editorTitle').textContent = fresh
      ? say('New journey', '新旅程')
      : say('Rename journey', '重新命名')
    $('editorLabel').textContent = say('Journey name', '旅程名稱')
    editor.querySelector('.editView').replaceChildren(picture(row, data))
    $('editorCancel').textContent = say('Cancel', '取消')
    $('editorDone').textContent = fresh
      ? say('Create journey', '建立旅程')
      : say('Save name', '儲存名稱')
    input.value = fresh ? '' : data.name
    input.placeholder = fallback(row)
    prompt(row, 'slotEditor')
    count()
    input.focus()
    input.select()
  }
  function count() {
    const length = Array.from(input.value.normalize('NFC')).length
    const over = length > 24
    $('nameCount').textContent = length + ' / 24'
    $('editorHelp').textContent = over
      ? say('Use up to 24 characters.', '名稱最多 24 個字。')
      : help()
    input.setAttribute('aria-invalid', String(over))
    $('editorDone').disabled = over || (pending?.raw !== null && !journeyName(input.value))
  }
  input.oninput = count
  editor.onsubmit = (event) => {
    event.preventDefault()
    if (!pending || editor.hidden || leaving || $('editorDone').disabled) return
    const row = pending
    const text = journeyName(input.value)
    if (row.raw === null) return load(row, text)
    if (!slots.rename(row, text)) return fail()
    render(say('Journey renamed.', '已更新旅程名稱。'))
    list.children[row.number - 1]?.querySelector('.renameSlot')?.focus()
  }
  function iconButton(css, icon, title, action) {
    const b = element('button', '', css)
    b.title = title
    b.setAttribute('aria-label', title)
    b.innerHTML = '<svg aria-hidden="true"><use href="#' + icon + '"/></svg>'
    b.onclick = action
    return b
  }
  function card(row, firstJourney) {
    const filled = row.raw !== null
    const live = current(row) && filled
    const card = element('article', '', live ? 'active' : filled ? 'occupied' : 'empty')
    card.dataset.slot = row.number
    const button = element('button', '', 'chooseSlot')
    const info = element('span', '', 'slotInfo')
    const data = details(row)
    const action = filled
      ? live
        ? say('Continue', '繼續旅程')
        : say('Load', '讀取存檔')
      : say('New journey', '新旅程')
    const title = element('strong', filled ? data.name : action)
    title.dir = 'auto'
    if (filled) title.title = data.name
    info.append(title)
    if (filled) {
      info.append(element('span', data.stats, 'slotStats'))
      info.append(element('small', data.date))
    } else if (!firstJourney) {
      info.append(
        element(
          'small',
          say(
            'Meet Lyra in Starclock Hall and follow her to the bridge.',
            '從星鐘大殿出發，跟著黎菈前往長橋。',
          ),
        ),
      )
    }
    const view = picture(row, data, true)
    if (data.guide) view.append(element('small', data.guide, 'slotGuide'))
    const cta = element(
      'span',
      filled || firstJourney ? action : say('Create', '建立旅程'),
      'slotAction',
    )
    if (live) button.setAttribute('aria-current', 'true')
    button.append(view)
    if (!firstJourney) button.append(info)
    button.append(cta)
    button.setAttribute(
      'aria-label',
      [
        action,
        slot(row),
        ...(filled ? [data.name, data.region, data.stats, data.guide, data.date] : [data.region]),
      ]
        .filter(Boolean)
        .join(' · '),
    )
    button.onclick = () => (filled ? load(row) : edit(row))
    card.append(button)
    if (filled) {
      const actions = element('span', '', 'slotTools')
      actions.append(
        iconButton('renameSlot', 'pencil', say('Rename ', '命名') + slot(row), () => edit(row)),
        iconButton('removeSlot', 'trash', say('Delete ', '刪除') + slot(row), () => confirm(row)),
      )
      card.append(actions)
    }
    return card
  }
  function render(message = '') {
    pending = null
    editor.hidden = true
    $('slotConfirm').hidden = true
    for (const view of menu.querySelectorAll('.editView')) view.replaceChildren()
    menu.setAttribute('aria-labelledby', 'saveHeading')
    $('slotPicker').hidden = false
    $('saveNow').hidden = !paused
    status.classList.remove('error')
    const entries = slots.list()
    const firstJourney = entries?.every((s) => s.raw === null)
    list.classList.toggle('firstJourney', !!firstJourney)
    list.replaceChildren(...(entries || []).map((row) => card(row, firstJourney)))
    const row = entries?.find(current)
    $('activeSave').textContent =
      row?.raw != null
        ? say('Current slot ', '目前存檔 ') + number(row)
        : say('Choose a slot', '選擇存檔欄位')
    if (!entries || slots.stale) return fail()
    if (firstJourney) {
      status.textContent = say(
        'Meet Lyra in Starclock Hall. Your journey saves automatically in this browser.',
        '在星鐘大殿與黎菈見面。遊戲進度會自動儲存在這個瀏覽器。',
      )
      return
    }
    status.textContent =
      message ||
      (entries.every((s) => s.raw !== null)
        ? say(
            'All slots full. Delete a save to start a new journey.',
            '三格已滿，刪除一格後就能建立新旅程。',
          )
        : say('Progress saves automatically in this browser.', '遊戲進度會自動儲存在這個瀏覽器。'))
  }

  function cancel() {
    if (!pending) return false
    const index = pending.number - 1
    const button = editor.hidden ? '.removeSlot' : pending.raw ? '.renameSlot' : '.chooseSlot'
    render()
    list.children[index]?.querySelector(button)?.focus()
    return true
  }
  $('editorCancel').onclick = $('slotCancel').onclick = cancel
  $('slotDelete').onclick = () => {
    if (!pending || leaving || $('slotConfirm').hidden) return
    const row = pending
    if (!slots.remove(row)) {
      render()
      fail()
    } else if (current(row)) reload()
    else {
      render(slot(row) + say(' deleted.', ' 已刪除。'))
      list.children[row.number - 1]?.querySelector('button').focus()
    }
  }
  $('saveNow').onclick = () => {
    if (save()) render(say('Progress saved.', '已儲存目前旅程。'))
    else fail()
  }
  return {
    cancel,
    open(isPaused) {
      paused = isPaused
      render()
      $('saveHeading').focus({ preventScroll: true })
    },
  }
}
