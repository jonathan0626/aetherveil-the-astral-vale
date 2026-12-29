import { surface } from './valley.js'
import { keepers } from './constellations.js'

// A prelude to lesson zero, not an extra lesson index. Existing saves can
// keep their lesson numbers even if the player never met a resident.
export function readPrelude(data) {
  const met = ['guide', 'healer', 'archivist', 'owl', 'fox', 'hare', 'pip', 'juniper', 'wick',
    'lark', 'reed', 'bram', 'luma', 'niva', 'sorrel', 'pavo', 'flint', 'iri', 'kestrel',
    ...keepers.map(k => k.id)].filter(
    (id) => Array.isArray(data?.met) && data.met.includes(id),
  )
  const result = met.length ? { met } : {}
  if (data?.lesson > 0 || (Array.isArray(data?.opened) && data.opened.includes('landing')))
    return result
  if (['meet', 'doors', 'road'].includes(data?.departure)) {
    // Old or interrupted transfers may resume outside the hall. Never
    // strand such a save behind an indoor interaction it cannot reach.
    if (data.position && !data.position.court && data.departure !== 'road') return result
    result.departure = data.departure
  }
  return result
}

export function meet(settings, id) {
  const met = (settings.met ??= [])
  if (!met.includes(id)) met.push(id)
  if (id === 'guide' && settings.departure === 'meet') settings.departure = 'doors'
}

export function firstDeparture(p, settings, dt) {
  if (!p.court || !settings.departure) {
    delete p.doorLift
    return
  }
  if (settings.departure !== 'road') p.doorLift = 0
  else if (p.doorLift < 1) p.doorLift = Math.min(1, p.doorLift + dt / 0.9)
  // An open door restored from a save must never pull the visitor back.
  if (p.doorLift < 0.86 && Math.abs(p.x) < 3.04 && p.z > 13.65) {
    p.z = 13.65
    p.vz = Math.min(0, p.vz)
  }
}

function mark(z, en, zh) {
  return { x: 0, y: surface(0, z), z, en, zh, type: 'path', hue: 0x7ae7ff }
}
const steps = [
  mark(-64, 'Courtyard steps', '前庭石階'),
  mark(-9, 'Mirrorlake crossing', '湖心橋道'),
  mark(52, 'Twin banners', '長橋雙旗'),
]
export const hallEntrance = mark(-96.9, 'Starclock Hall', '星鐘大殿')
export function nextLight(p, chest) {
  for (const stop of steps) if (p.z < stop.z - 6) return stop
  return chest
}

export const greetings = {
  ...Object.fromEntries(keepers.map(k => [k.id, [k.greeting]])),
  iri: [['I’m Iri. Careful with that red thread. It runs all the way to the top of the spire.',
    '我是伊璃。小心腳邊這根紅線，另一端還繫在塔頂呢。']],
  kestrel: [['Kestrel, sky post. If you’re expecting a letter, check your hood. That’s where I’d drop it.',
    '巡空員風隼，專送空郵。等信嗎？先摸摸兜帽裡面，我最愛往那裡投。']],
  niva: [['Niva. Ridge watch. See those tracks? The short pairs are paws. The long line is where a wing brushed the snow.', '我是雪芮，在這裡巡山。看雪上那兩行腳印，旁邊那道長痕是翅膀掃過的。']],
  sorrel: [['Hold still. There’s a whole garden on your sleeve. Look at all that pollen!', '別動！你袖口沾了一整座花園呢。瞧，都是花粉！我是栗芽。']],
  pavo: [['I trim these lamps at dusk. The little wings know their way home by the last one.', '我叫靛羽。黃昏得把燈芯修短一點，小傢伙們會循著最後一盞燈回巢。']],
  flint: [['Name’s Flint. I mend vents. I also settle arguments between things with tails.', '叫我烏炭。我的工作是修火口，偶爾也得幫長尾巴的傢伙們勸架。']],
  luma: [
    ['Can you hold this end of my chart? The wind is trying to send it back to the stars.', '能幫我壓著星圖的這一角嗎？風一直想把它送回天上。'],
    ['I’m Luma. See that little streak? I’ve rubbed it out three times and it keeps coming back.', '我叫露瑪。看到那道小小的光痕了嗎？我已經擦掉三次了，它還是會冒出來。'],
  ],
  bram: [['Hold out your hand. Feel that little thump? An apple just fell on the mill roof. That’s our breakfast bell.', '手放上來，感覺到那一下了嗎？蘋果剛好砸在屋頂上。那是我們的開飯鈴。']],
  reed: [['Soft steps. See the antlers beyond the lilies? I’m Reed. I know those two by ear.', '腳步輕一點。看見睡蓮後面的鹿角了嗎？我是鶴羽。那兩隻啊，我聽聲音就認得。']],
  pip: [['Mind the ink! I’m Pip. Have you ever sent a letter by paper bird?', '小心，墨水還沒乾！我是皮普。你寄過紙鳥信嗎？']],
  juniper: [['Juniper, at your service. Would you mind holding this basket while I tie the ribbon?', '我是杜松。可以幫我提一下花籃嗎？我把緞帶繫好。']],
  wick: [['Call me Wick. Step closer. Your shadow is about to catch the next lamp.', '大家都叫我燈芯。靠近些，你的影子都快碰到下一盞燈了。']],
  lark: [['Welcome to Dawnwing. I’m Lark. Mind the little paper birds, they’re still learning to fly.', '歡迎來到晨翼驛站。我叫雲雀。走路當心，這些紙鳥還不太會飛。']],
  guide: [
    [
      'Was that your footstep? For a moment I thought I’d heard the thirteenth bell.',
      '是你的腳步聲呀……我還以為，是第十三聲鐘響。',
    ],
    [
      'I’m Lyra. A little moth lives in the light of my staff. She knows every way out of this hall.',
      '我叫黎菈。我的杖光裡住著一隻小星蛾，這座殿裡的每條路，牠都認得。',
    ],
    [
      'Your broom is under the twin banners, across the lake. Shall we let her lead the way?',
      '湖對岸的雙旗旁，有只裝著掃帚的箱子。想讓牠替你帶路嗎？',
    ],
  ],
  healer: [
    [
      'Hold still. See how the water turns silver when you put your hand near it?',
      '先別動。瞧，你的手一靠近，泉水就泛起了銀光。',
    ],
    [
      'A single sip will do. Leave a little for the moths that come here after dark.',
      '喝一口就夠了。留一點給星蛾吧，牠們入夜後會來這裡。',
    ],
  ],
  archivist: [
    [
      'Careful with that book. The creatures inside it are still breathing.',
      '翻頁時輕些，書裡的魔獸還在呼吸呢。',
    ],
    [
      'Listen closely. Each one draws breath a little differently before it strikes.',
      '仔細聽。牠們出招前吸氣的聲音，每一隻都不一樣。',
    ],
  ],
  fox: [
    [
      'Smell that? Moon mint. It grows where the waterfall catches the light.',
      '聞到了嗎？是月薄荷。只有瀑布濺起月光的地方才長得出來。',
    ],
  ],
  hare: [
    [
      'Hold this up to the lantern. See that little moon inside? It took me three nights to cut it.',
      '舉高一點，對著燈看。瞧見裡頭那彎月亮了嗎？我磨了三個晚上呢。',
    ],
  ],
  owl: [
    [
      'Evening or morning, there’s always a seat by my fire. What brings you here?',
      '無論早晚，爐火旁總有你的位置。你是為了什麼而來？',
    ],
  ],
}
