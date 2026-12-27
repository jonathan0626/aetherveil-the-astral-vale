import { questions, encounters, matchSpirit, encounterPage } from './story.js'

const byId = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
let zh = (params.get('lang') || navigator.language).startsWith('zh')
const t = (en, tw) => (zh ? tw : en)
const answers = []
// Preserve old links, but never turn an arbitrary query into a destination.
const legacy = params.get('spirit')
if (Object.hasOwn(encounters, legacy)) location.replace(encounterPage(legacy, zh))

const icons = [
  'M2 18a10 10 0 0 1 20 0M6 18a6 6 0 0 1 12 0M1 13h22M5 13V9M9 13V6M15 13V6M19 13V9M2 21q2-2 5 0t5 0 5 0 5 0',
  'M3 3q4 3 9 1t9 0M5 5v10l-3-3m3-4 3-2m4-1v16m-3-7 3 3 3-3m-6-5 3 3 3-3m4-5v11l3-3m-3-4-3-2',
  'M2 16h20M6 16a6 6 0 0 1 12 0M12 3v4M5 6l2 2M19 6l-2 2M2 10l2 1M22 10l-2 1M6 19h12M9 22h6',
  'M4 17c4-5-1-12 8-12s4 7 8 12ZM10 5V3a2 2 0 0 1 4 0v2M9 17c0 5 6 5 6 0M9 9l-1 4',
  'M5 18C0 10 8 4 21 3c-4 6 1 18-13 16M3 22 16 9M8 17l1-6M11 14l5 1',
  'M2 16l2-5 8-3 7 2 3 7-5 3-12-1ZM4 11l6 4 9-5M10 15l-1 4M14 1v4M12 3h4M4 4v4M2 6h4',
  'M9 17V5l12-3v12M9 9l12-3M9 17a3.5 3 0 1 0-7 0 3.5 3 0 1 0 7 0M21 14a3.5 3 0 1 0-7 0 3.5 3 0 1 0 7 0',
  'M2 7q3-3 5 0t5 0 5 0 5 0M2 12q3-3 5 0t5 0 5 0 5 0M2 17q3-3 5 0t5 0 5 0 5 0',
  'M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3',
]
function icon(path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const line = document.createElementNS(svg.namespaceURI, 'path')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  line.setAttribute('d', path)
  svg.append(line)
  return svg
}

function showQuestion() {
  const i = answers.length
  const { prompt, choices } = questions[i]
  byId('title').textContent = t('Which spirit sails with you?', '誰會和你一起啟航？')
  byId('count').textContent = '0' + (i + 1) + ' / 0' + questions.length
  byId('prompt').textContent = t(...prompt)
  byId('back').hidden = i === 0
  byId('back').replaceChildren(icon('M20 12H4M11 5l-7 7 7 7'), t('Go back', '上一步'))
  byId('choices').replaceChildren(...choices.map((choice, n) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.append(icon(icons[i * 3 + n]), t(...choice), icon('M9 6l6 6-6 6'))
    button.onclick = () => {
      if (answers.length === questions.length) return
      answers.push(n)
      if (answers.length === questions.length) {
        location.assign(encounterPage(matchSpirit(answers), zh))
        return
      }
      render(true)
    }
    return button
  }))
}

function render(moveFocus = false) {
  const lang = t('en', 'zh')
  document.documentElement.lang = t('en', 'zh-Hant')
  document.title = t('Which spirit sails with you?', '誰會和你一起啟航？') + ' · AETHERVEIL'
  byId('language').textContent = t('繁體中文', 'English')
  byId('language').lang = t('zh-Hant', 'en')
  document.querySelectorAll('.play').forEach((a) => (a.href = './?lang=' + lang))
  byId('skip').textContent = t('Play AETHERVEIL', '進入星穹秘境')
  byId('feedback').replaceChildren(t('Suggest a spirit', '投稿星伴靈感'), icon('M5 19 19 5M6 5h13v13'))
  showQuestion()
  document.querySelector('main').hidden = false
  history.replaceState(null, '', '?lang=' + lang)
  if (moveFocus) {
    byId('prompt').focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
}

byId('language').onclick = () => {
  zh = !zh
  render()
}
byId('back').onclick = () => {
  answers.pop()
  render(true)
}
// Back from a result may restore the old page from the browser cache.
window.addEventListener('pageshow', (event) => {
  if (event.persisted && answers.length === questions.length) {
    answers.pop()
    render()
  }
})
if (!Object.hasOwn(encounters, legacy)) render()
