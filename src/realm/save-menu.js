import { readJournal } from './journal.js'
import { levelOf } from './progression.js'
import { steps } from './lessons.js'
import { seals } from './valley.js'

const $ = (id) => document.getElementById(id)
const number = (entry) => String(entry.number).padStart(2, '0')

function element(tag, text, className) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  return node
}

export function saveMenu(slots, settings, begin) {
  const say = (en, zh) => (settings.zh ? zh : en)
  const current = (row) => row.key === slots.current
  const name = (row) => say('Slot ', '存檔 ') + number(row)
  const status = $('saveStatus')
  const list = $('saveList')
  let pending = null
  let paused = false
  let leaving = false

  function details(row) {
    const save = readJournal({ getItem: () => row.raw }, 'en')
    const count = save.friends.size
    const stats = [
      'Lv. ' + levelOf(save.progress.xp),
      say('Seals ', '星印 ') + save.found.size + '/' + seals.length,
      say('Spirits ', '星伴 ') + count,
    ].join('  ·  ')
    let stamp
    try {
      stamp = new Date(JSON.parse(row.raw).savedAt)
    } catch {}
    const date =
      stamp?.getTime() > 0
        ? stamp.toLocaleString(settings.zh ? 'zh-TW' : 'en-GB', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
        : say('Earlier save', '先前的旅程')
    const tutorial =
      save.lesson < steps.length
        ? say('Guide ', '導引 ') + (save.lesson + 1) + '/' + steps.length + '  ·  '
        : ''
    return [stats, tutorial + date]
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

  function choose(row) {
    if (leaving || pending) return
    if (current(row) && row.raw !== null) {
      if (slots.stale) return fail()
      begin()
      return
    }
    if (paused && !slots.save(settings)) return fail()
    if (slots.select(row, settings)) reload()
    else fail()
  }

  function confirm(row) {
    pending = row
    $('slotConfirmTitle').textContent = say('Delete ', '刪除') + name(row) + say('?', '？')
    $('slotConfirmStats').textContent = details(row).join('\n')
    $('slotConfirmNote').textContent = current(row)
      ? say(
          'This ends your active journey and permanently deletes its progress.',
          '將結束目前旅程，這格的所有進度都會永久刪除。',
        )
      : say(
          'All progress in this slot will be permanently deleted.',
          '這格的所有進度都會永久刪除。',
        )
    $('slotPicker').hidden = true
    $('slotConfirm').hidden = false
    status.textContent = ''
    $('slotCancel').focus()
  }

  function card(row) {
    const filled = row.raw !== null
    const live = current(row) && filled
    const card = element('article', '', live ? 'active' : filled ? 'occupied' : 'empty')
    card.dataset.slot = row.number
    const button = element('button', '', 'chooseSlot')
    const index = element('span', number(row), 'folio')
    index.setAttribute('aria-hidden', 'true')
    const info = element('span', '', 'slotInfo')
    const action = filled
      ? live
        ? say('Continue', '繼續旅程')
        : say('Load', '讀取')
      : say('New journey', '新旅程')
    const [main, sub] = filled
      ? details(row)
      : [say('New journey', '新旅程'), say('Begin with the full tutorial', '從新手導引第 1 步開始')]
    info.append(element('strong', main), element('small', sub))
    const hint = element('span', filled ? action : '+', 'slotAction')
    button.append(index, info, hint)
    button.setAttribute('aria-label', [action, name(row), main, sub].join(' · '))
    button.onclick = () => choose(row)
    card.append(button)
    if (filled) {
      const remove = element('button', '', 'removeSlot')
      remove.title = say('Delete ', '刪除') + name(row)
      remove.setAttribute('aria-label', remove.title)
      remove.innerHTML = '<svg aria-hidden="true"><use href="#trash"/></svg>'
      remove.onclick = () => confirm(row)
      card.append(remove)
    }
    return card
  }

  function render(message = '') {
    pending = null
    $('slotConfirm').hidden = true
    $('slotPicker').hidden = false
    $('saveNow').hidden = !paused
    status.classList.remove('error')
    const entries = slots.list()
    list.replaceChildren(...(entries || []).map(card))
    const row = entries?.find(current)
    $('activeSave').textContent =
      row?.raw != null
        ? say('Playing · ', '目前旅程 · ') + name(row)
        : say('Choose a slot', '選擇存檔欄位')
    if (!entries || slots.stale) return fail()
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
    render()
    list.children[index]?.querySelector('.removeSlot')?.focus()
    return true
  }

  $('slotCancel').onclick = cancel
  $('slotDelete').onclick = () => {
    if (!pending || leaving) return
    const row = pending
    if (!slots.remove(row)) {
      render()
      fail()
    } else if (current(row)) reload()
    else {
      render(name(row) + say(' deleted.', ' 已刪除。'))
      list.children[row.number - 1]?.querySelector('button').focus()
    }
  }
  $('saveNow').onclick = () => {
    if (slots.save(settings)) render(say('Progress saved.', '已儲存目前旅程。'))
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
