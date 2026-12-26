import { questions, encounters, matchSpirit } from './story.js'
import { spirits } from '../realm/bond.js'
import lumen from '../../docs/spirits/lumen.webp'
import fox from '../../docs/spirits/fox.webp'
import owl from '../../docs/spirits/owl.webp'
import ray from '../../docs/spirits/ray.webp'
import hare from '../../docs/spirits/hare.webp'
import ember from '../../docs/spirits/ember.webp'
import hart from '../../docs/spirits/hart.webp'

const portraits = { lumen, fox, owl, ray, hare, ember, hart }
const byId = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
let zh = (params.get('lang') || navigator.language).startsWith('zh')
const t = (en, tw) => (zh ? tw : en)
const answers = []
let spirit = spirits.find((s) => s.id === params.get('spirit'))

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
      answers.push(n)
      if (answers.length === questions.length) {
        const id = matchSpirit(answers)
        spirit = spirits.find((s) => s.id === id)
      }
      render(true)
    }
    return button
  }))
}

function showResult() {
  const { id, tint, final } = spirit
  const { story, hint } = encounters[id]
  const name = t(spirit.en, spirit.zh)
  document.body.style.setProperty('--tint', '#' + tint.toString(16).padStart(6, '0'))
  byId('portrait').src = portraits[id]
  byId('portrait').alt = name + ' · ' + t(...final)
  byId('found').textContent = t('Your spirit', '你的星伴') + '  /  ' + t(...final)
  byId('name').textContent = name
  byId('story').textContent = t(...story)
  byId('where').textContent = t('Where to meet ' + name, '在遊戲中遇見' + name)
  byId('hint').textContent = t(...hint)
  byId('play').replaceChildren(t('Play AETHERVEIL', '進入星穹秘境'), icon('M3 12H21M14 5l7 7-7 7'))
  byId('share').replaceChildren(
    icon('M12 15V2M7 7l5-5 5 5M7 10H4v11h16V10h-3'),
    navigator.share ? t('Share', '分享') : t('Copy link', '複製連結'),
  )
  byId('restart').replaceChildren(
    icon('M4 10a8.5 8.5 0 1 1 1 8M4 4v6h6'),
    t('Sail again', '重新啟航'),
  )
}

function render(moveFocus = false) {
  const lang = t('en', 'zh')
  const title = t('Which spirit sails with you?', '誰會和你一起啟航？')
  document.documentElement.lang = t('en', 'zh-Hant')
  document.title = (spirit ? t(spirit.en, spirit.zh) + ' · ' : '') + title + ' · AETHERVEIL'
  byId('language').textContent = t('繁體中文', 'English')
  byId('language').lang = t('zh-Hant', 'en')
  document.querySelectorAll('.play').forEach((a) => (a.href = './?lang=' + lang))
  byId('skip').textContent = t('Play AETHERVEIL', '進入星穹秘境')
  byId('feedback').replaceChildren(t('Suggest a spirit', '投稿星伴靈感'), icon('M5 19 19 5M6 5h13v13'))
  byId('notice').textContent = ''
  byId('manual').hidden = true
  byId('skip').hidden = !!spirit
  byId('portrait').hidden = !spirit
  byId('question').hidden = !!spirit
  byId('result').hidden = !spirit
  document.body.classList.toggle('met', !!spirit)
  if (spirit) showResult()
  else showQuestion()
  document.querySelector('main').hidden = false
  const route = new URLSearchParams({ lang })
  if (spirit) route.set('spirit', spirit.id)
  history.replaceState(null, '', '?' + route)
  if (moveFocus) {
    byId(spirit ? 'name' : 'prompt').focus({ preventScroll: true })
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
byId('restart').onclick = () => {
  answers.length = 0
  spirit = undefined
  render(true)
}
byId('share').onclick = async () => {
  const url = location.href
  const title = document.title
  if (navigator.share) {
    try {
      await navigator.share({ title, url })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  if (url !== location.href) return
  try {
    await navigator.clipboard.writeText(url)
    byId('notice').textContent = t('Link copied.', '已複製連結。')
  } catch {
    const input = byId('manual')
    input.value = url
    input.hidden = false
    input.setAttribute('aria-label', t('Share link', '分享連結'))
    byId('notice').textContent = t('Copy the link below.', '請複製下方連結。')
    input.focus()
    input.select()
  }
}
render()
