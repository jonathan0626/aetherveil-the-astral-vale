import { routineHint } from './ecosystem.js'
import { voicePanel } from './voice-panel.js'
import { gates, frontiers, surface } from './valley.js'
import { species, territories } from './wildlife.js'
import { guardianHealth } from './combat.js'
import { beastName } from './hunts.js'
import { get, icon, selectRow } from './folio-art.js'

// A plate is available to study before a fight. Only a real encounter
// inscribes it in the journal. Opening the book never awards progress.
const fieldNotes = {
  'warden:mirror': [
    'Tidal bolt',
    '潮汐彈',
    'Sidestep when the fins lift. A single bolt travels straight.',
    '雙鰭抬起時向側面移動，避開直線飛來的水彈。',
  ],
  'boss:mirror': [
    'Double tide',
    '回潮雙擊',
    'Two waves, two speeds. Keep moving after the first slow shot.',
    '第一發水彈較慢，第二發會加速追上。躲過第一發後繼續移動。',
  ],
  'warden:briar': [
    'Thorn ring',
    '棘環',
    'One bolt flies down the middle. Leave the ring before it arrives.',
    '棘環中央也藏著一發魔彈，橫移至整圈之外。',
  ],
  'boss:briar': [
    'Crown of thorns',
    '萬棘花冠',
    'The outer ring gains more thorns at half health. Roll across its edge.',
    '生命減半時，外圈會長出更多荊棘。抓準時間翻滾穿過邊緣。',
  ],
  'warden:ember': [
    'Fire fan',
    '扇形火彈',
    'Three shots spread horizontally. Fly up or down to slip past.',
    '三發火彈水平展開。騎上掃帚，拉高或降低飛行高度。',
  ],
  'boss:ember': [
    'Furnace wings',
    '焚天翼火',
    'Watch the jaw open. Change altitude to clear the wider fan of fire.',
    '看準龍口張開的時機，改變高度，避開沿著翼展鋪開的火網。',
  ],
  'warden:frost': [
    'Twin fangs',
    '雙牙',
    'Its charge closes the distance. Save a dodge for the second shot.',
    '冰狼蓄力時會急速逼近，保留一次翻滾躲開第二擊。',
  ],
  'boss:frost': [
    'Winter rush',
    '凜冬連襲',
    'Run across its line of fire. The pack leader fires in quick bursts.',
    '狼王會接連射擊。橫向奔跑，等最後一發出手再反擊。',
  ],
  'warden:crown': [
    'Crossfire',
    '交錯弧光',
    'The two curves meet where you stood. Leave that point quickly.',
    '兩道弧光會在你原本站立的位置相交，出手後立刻離開原地。',
  ],
  'boss:crown': [
    'Eclipse',
    '蝕月合圍',
    'The open center is a trap. Move away from the point where the arcs meet.',
    '兩翼射出的弧光向內包夾。中央的空隙會合攏，別停在原地。',
  ],
  'warden:storm': [
    'Leading shot',
    '預判雷擊',
    'It aims ahead of you. Reverse direction as the shot leaves.',
    '雷鷹會預判你的去向。在牠射擊的瞬間反向移動。',
  ],
  'boss:storm': [
    'Forked lightning',
    '分岔雷霆',
    'A spreading volley leads your flight. Break your rhythm at release.',
    '雷翼預判飛行路徑後散射。等雷光離爪，再急轉或下降。',
  ],
  'warden:gale': [
    'Shuttle pair',
    '雙梭',
    'Two darts leave one wing together. Step away from the firing wing.',
    '梭羽隼會從同一側射出雙梭，往另一側移動。',
  ],
  'boss:gale': [
    'Closing weave',
    '合經引緯',
    'Hold the gap between the blue threads, then dodge the single golden dart. Rage widens the fan.',
    '站穩青絲之間的空隙，再橫移閃過金梭。狂怒時，絲網會往兩側張開。',
  ],
  'ground:plume': [
    'Quill fan',
    '緋羽扇',
    'Look for the spread of tail feathers. Weave between the quill trails.',
    '尾羽張開時，往羽針射線之間的空隙移動。',
  ],
  'ground:pangolin': [
    'Rolling scales',
    '鏡甲滾擊',
    'When the scales close, step off the charge line. Strike as it uncurls.',
    '看見牠蜷成球就離開衝鋒路線，趁鱗甲舒展時反擊。',
  ],
  'ground:briar': [
    'Antler strike',
    '近身角擊',
    'Keep your distance. Roll past the antlers when the stag lowers its head.',
    '留意低頭蓄力的動作，往鹿角外側翻滾。',
  ],
  'ground:ember': [
    'Burning bite',
    '熾焰撕咬',
    'Draw out the bite, then turn and fire during recovery.',
    '引牠撲咬後拉開距離，趁牠收勢時回身攻擊。',
  ],
  'ground:frost': [
    'Frost bite',
    '霜牙撲擊',
    'A short windup gives little time to react. Freeze it before it closes in.',
    '出招很快，趁牠靠近前施放霜凍，爭取拉開距離的時間。',
  ],
  'ground:storm': [
    'Thunder pulse',
    '雷鳴震波',
    'Back out of the ring. Crossing behind the ram still leaves you in range.',
    '震波會向四周擴散。退到光圈外，繞到背後仍會受傷。',
  ],
  'ground:crown': [
    'Shadow dash',
    '影襲',
    'Wait for the lynx to commit, then roll across its path.',
    '等猞猁鎖定方向，再往衝刺路線的側面翻滾。',
  ],
  'ground:colossus': [
    'Glacial quake',
    '冰川震地',
    'Time your roll to cross the expanding shockwave.',
    '等震波向外擴散，趁它逼近時翻滾穿過。',
  ],
  'ground:scarab': [
    'Armored charge',
    '重甲衝撞',
    'Dodge sideways. Strike the exposed shell while the scarab recovers.',
    '橫向躲過衝撞。甲殼會短暫鬆開，趁牠停下時反擊。',
  ],
  'ground:scorpion': [
    'Triple sting',
    '三線毒刺',
    'Move between the three marked lanes before the tail snaps forward.',
    '尾刺甩出前會標出三條射線，先移到射線之間的空隙。',
  ],
}
const placeNames = {
  briar: ['Bridge trails', '湖光長橋周邊'],
  ember: ['Southern trails', '南境步道'],
  frost: ['Northern ridge', '北部山稜'],
  storm: ['Cloister approach', '潮汐修院西側'],
  plume: ['Silk Mill approach', '緋絹風磨西徑'],
  pangolin: ['Cloudloom high road', '雲織天塔高徑'],
  crown: ['West of the Court', '星鐘王庭西側'],
}
const entries = ['boss', 'warden', 'ground'].map((rank) => {
  const list =
    rank === 'ground'
      ? Object.keys(species)
      : gates
          .slice()
          .sort((a, b) => a.rank - b.rank)
          .map((g) => g.id)
  return list.map((id) => {
    const ground = rank === 'ground'
    const tag = rank + ':' + id
    const gate = gates.find((g) => g.id === id)
    const kind = ground ? species[id] : null
    const place = ground ? frontiers.find((f) => f.species === id) : gate
    return {
      tag,
      ground,
      id,
      place,
      notes: fieldNotes[tag],
      img: './portraits/' + rank + '-' + id + '.webp',
      name: (zh) => (ground ? (zh ? kind.zh : kind.en) : beastName(gate, rank === 'boss', zh)),
      color: '#' + (kind?.hue ?? gate.hue).toString(16).padStart(6, '0'),
      hp: ground ? kind.health : guardianHealth(gate.rank - 1, rank === 'boss'),
    }
  })
})
export const plates = entries.flat()
export function patrolPoint(id, p) {
  let best,
    distance = Infinity
  for (const t of territories) {
    if (t.species !== id) continue
    const d = Math.hypot(t.x - p.x, t.z - p.z)
    if (d < distance) {
      best = t
      distance = d
    }
  }
  if (!best) return null
  const { x, z } = best
  return { x, z, y: surface(x, z), hue: best.hue, en: species[id].en, zh: species[id].zh }
}
export function bestiary(settings, actions) {
  const { track } = actions
  const player = voicePanel(settings, actions)
  const root = get('bestiary')
  let rank = 0,
    choice = 2
  const tr = (en, zh) => (settings.zh ? zh : en)
  function open() {
    root.innerHTML =
      '<header class="folioTools"><div id="speciesIndex" class="folioSelector"></div><strong class="folioCount">' +
      tr('Seen', '已發現') +
      ' ' +
      Object.keys(settings.bestiary).length +
      ' / ' +
      plates.length +
      '</strong></header>' +
      '<div id="beastPlate"></div><div id="creatureVoice"></div><div id="beastList"></div>'
    selectRow(
      get('speciesIndex'),
      [tr('Bosses', '首領'), tr('Wardens', '守衛'), tr('Wilds', '野獸')],
      rank,
      (index) => {
        rank = index
        choice = 0
        drawList()
      },
    )
    drawList()
  }
  function drawList() {
    const list = get('beastList')
    list.style.setProperty('--n', entries[rank].length)
    list.replaceChildren(
      ...entries[rank].map((entry, index) => {
        const button = document.createElement('button')
        const seen = settings.bestiary[entry.tag] !== undefined
        button.className = 'beastChoice'
        button.style.setProperty('--hue', entry.color)
        button.title = entry.name(settings.zh)
        button.setAttribute('aria-label', button.title + (seen ? tr(' · Seen', ' · 已發現') : ''))
        button.innerHTML = '<img alt="" src="' + entry.img + '">' + (seen ? icon('done') : '')
        button.onclick = () => choose(index)
        button.onkeydown = (event) => {
          const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
          if (!step) return
          event.preventDefault()
          choose((index + step + list.children.length) % list.children.length)
          list.children[choice].focus()
        }
        return button
      }),
    )
    choose(choice)
  }
  function choose(n) {
    choice = n
    const entry = entries[rank][n]
    player.mount(get('creatureVoice'), entry)
    const { notes, tag, id, ground, place } = entry
    const zh = Number(settings.zh)
    const region = place ? tr(place.en, place.zh) : placeNames[id][zh]
    const defeated = settings.bestiary[tag]
    const area = get('beastPlate')
    const name = entry.name(settings.zh)
    for (const [i, button] of Array.from(get('beastList').children).entries())
      button.setAttribute('aria-pressed', String(i === n))
    area.style.setProperty('--hue', entry.color)
    area.innerHTML =
      '<figure><img alt="' +
      name +
      '" src="' +
      entry.img +
      '"></figure>' +
      '<article aria-live="polite"><div class="habitat">' +
      icon('pin') +
      region +
      '</div>' +
      '<h2>' +
      name +
      '</h2><div class="plateStats"><span>' +
      tr('HP ', '生命 ') +
      entry.hp +
      '</span><span>' +
      (defeated === undefined
        ? tr('Not yet seen', '尚未遭遇')
        : defeated
          ? tr('Defeated ', '擊敗 ') + defeated
          : tr('Seen', '已遭遇')) +
      '</span></div><strong>' +
      notes[zh] +
      '</strong><p>' +
      notes[zh + 2] +
      '</p><p class="habits">' +
      routineHint(entry, settings.hour, settings.zh) +
      '</p>' +
      '<button class="vellum" id="followBeast">' +
      icon('guide') +
      (ground ? tr('Track patrol', '追蹤巡邏路線') : tr('Track gate', '追蹤據點')) +
      '</button></article>'
    get('followBeast').onclick = () => track(ground ? id : place)
  }
  return { open, close: player.close }
}
