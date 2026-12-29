import { fauna, fieldStage, habitats } from './habitat-data.js'

export const fieldNotes = {
  spirefall: {
    title: ['One ear to the sky', '聽風的長耳朵'], gold: 12,
    offer: ['Leave some winter clover in the west bed. Then wait by the seal. I’ll watch the kite. You watch the ears.',
      '把雪地苜蓿放到西邊的草床，再退回星印旁。隼交給我盯，你留意兔子的耳朵。'],
    plant: ['Lay winter clover', '放上雪地苜蓿'],
    steps: [
      ['West bed · Lay the clover', '西側草床 · 放上苜蓿'],
      ['Watch a hare feed from the seal', '回星印旁靜候霜穗兔進食'],
      ['Return to Niva', '回報雪芮'],
    ],
    after: ['One ear on the grass, one on the sky. A scout could learn from that rabbit.',
      '一隻耳朵貼著草，一隻聽著天。連巡守員都該跟牠學學。'],
  },
  canopy: {
    title: ['A parcel of gold', '一喙金粉'], gold: 15,
    offer: ['Open the west orchid and step back to the seal. See if the little courier brings its gold to the eastern bloom.',
      '撥開西側的蘭花，退回星印旁。看看小信使會不會把金粉帶到東邊那朵。'],
    plant: ['Open the orchid', '撥開蘭花'],
    steps: [
      ['West bloom · Open the orchid', '西側花叢 · 撥開蘭花'],
      ['Watch the jewelwing fly east from the seal', '回星印旁看蜂鳥向東傳粉'],
      ['Tell Sorrel or Pavo', '回報栗芽或靛羽'],
    ],
    after: ['There. A fleck of gold in the eastern cup. Next spring we’ll have twice the blooms.',
      '瞧，東邊的花心多了一點金光。明年春天，這裡會開滿花。'],
  },
  kiln: {
    title: ['Room for two', '兩處暖石'], gold: 14,
    offer: ['One vent, two stubborn newts. Crack the crust on the eastern bed. Step back to the seal and we’ll see who moves first.',
      '一個火口，兩隻倔脾氣。幫我敲開東側的硬殼，再退回星印旁，看誰先搬家。'],
    plant: ['Clear the east vent', '疏通東側火口'],
    steps: [
      ['East vent · Break the crust', '東側火口 · 敲開硬殼'],
      ['Watch both vents from the seal', '回星印旁等兩隻蠑螈各自取暖'],
      ['Return to Flint', '回報烏炭'],
    ],
    after: ['Two warm stones and no flying sparks. Listen to that. Best shift I’ve had in weeks.',
      '各有各的暖石，總算沒火花亂飛了。聽，多安靜。這幾週就數今天最清閒。'],
  },
}

const voices = {
  niva: {
    day: ['The kite banks before it dives. If a hare thumps twice, the rest are already halfway home.',
      '極光隼俯衝前會壓低一側翅膀。等你聽見第二聲跺腳，兔群已經跑遠了。'],
    night: ['Quiet now. Even the kite folds its wings at dusk. I mark the burrows before the snow fills them in.',
      '噓。入夜連隼也收翅了。我得趁新雪還沒蓋住洞口，先做個記號。'],
    detail: ['Watch from here. A sprint or wand flash will send the whole family back to cover.',
      '就站在這兒看。腳步一急，或是魔杖一閃，整窩都要躲起來了。'],
  },
  sorrel: {
    day: ['My best gardener weighs less than a seed packet. Look for the green throat over the orchids.',
      '我最好的園丁比一包種子還輕。蘭花上那一抹翠綠，看到沒？'],
    night: ['I’m sorting seeds. Pavo keeps the lamps low so the nestlings can sleep.',
      '我在分花種。靛羽把燈調暗了，小鳥才能安心睡覺。'],
    detail: ['Count the petals. The flower with two folded knives is a mantis. Never put your nose in that one.',
      '數數花瓣。多了兩把摺刀的那朵是螳螂，鼻子可別湊上去聞。'],
  },
  pavo: {
    day: ['I mend wicks while Sorrel works. A wing beats so quickly it looks like a little tear in the light.',
      '栗芽忙採種，我就補燈芯。蜂鳥振翅快得像是在日光上剪了個小口。'],
    night: ['I leave one lamp for the late birds. Stand on the seal and you can see their last flight.',
      '晚歸的小鳥還有一盞燈。站在星印上，剛好能看到最後一趟飛行。'],
    detail: ['When Sorrel brings the seeds I turn the lamp towards the orchids. A mantis can hide its colour, not its shadow.',
      '栗芽送來花種，我就把燈轉向花叢。螳螂能藏起顏色，可藏不住影子。'],
  },
  flint: {
    day: ['That rumbling isn’t the forge. Two newts, all that valley, and both want the very same rock.',
      '那陣低鳴可不是爐子。谷地這麼大，兩隻蠑螈偏偏看上同一塊石頭。'],
    night: ['Listen for scraping under the crust. The pangolins dig for grubs. Saves me a night of shovelling.',
      '聽，硬殼底下沙沙響。穿山甲在挖蟲子，省了我一晚的鏟土工。'],
    detail: ['When they flare their gills, give them room. A pangolin digging nearby sometimes opens a second warm spot.',
      '牠們豎起鰓冠時，記得讓開。穿山甲在附近挖土，有時會多露出一處暖地。'],
  },
}

const reports = {
  alarm: ['Easy. They heard us. Wait by the seal and give them a moment.', '慢一點，牠們聽見了。回到星印旁，給牠們一點時間。'],
  hunt: ['Keep still. See that pause before the strike?', '先別動。看見撲擊前那一瞬間的停頓了嗎？'],
  miss: ['Missed by a whisker. That lookout earned its supper.', '就差一根鬍鬚。今天放哨的那隻該加餐了。'],
  caught: ['A catch. We’ll leave the shelter quiet until the family ventures out again.', '得手了。我們離巢穴遠一些，等其他小傢伙自己探出頭來。'],
  watch: ['I’ll keep the ridge clear for a moment. Now watch the grass.', '我先盯著山脊。趁現在，看看草床。'],
  graze: ['See the ears above the clover? Even at breakfast, one stays up.', '草床上方露出的那對耳朵，連吃飯都要豎起一隻。'],
  sip: ['The beak just touched the bloom. A tiny dab of gold is all it needs.', '鳥喙剛碰到花了。只沾一點金粉就夠了。'],
  exchange: ['Fresh seed for fresh lamp oil. We meet here when our rounds cross.', '新鮮花種換一壺燈油。我們換班時都在這兒碰面。'],
  pollen: ['A golden passenger! Watch the other bloom now.', '金粉搭上便車了！快看另一朵。'],
  duel: ['There go the frills. They’ll square off until one backs down.', '鰓冠張開了。這兩隻要對峙到有一方退讓才肯罷休。'],
  yield: ['There. The smaller claim goes cold until the next round.', '瞧，一隻退回去了。這塊暖石暫時有了主人。'],
  dig: ['There’s our second vent! That pangolin just saved me a shovel.', '第二個火口通了！這隻穿山甲真是好幫手。'],
  rake: ['I’ve raked out the ash. Watch them follow the heat.', '灰挖開了。看牠們怎麼循著熱氣爬過去。'],
  lantern: ['The light caught the edge of a claw. The birds can see it now.', '燈光照到鐮足邊緣了。小鳥現在也看得見了。'],
  plant: ['I’ve opened a fresh bloom. Now we wait for a visitor.', '剛撥開一朵新花。等客人上門吧。'],
}

export function acceptStudy(s, id) {
  if (!Object.hasOwn(fieldNotes, id) || fieldStage(s, id)) return false
  s.fieldwork ??= {}
  s.fieldwork[id] = 1
  return true
}

export function collectStudy(s, id) {
  if (!Object.hasOwn(fieldNotes, id) || fieldStage(s, id) !== 3) return false
  const coins = s.progress?.coins, reward = fieldNotes[id].gold
  if (!Number.isInteger(coins) || coins < 0 || coins + reward > 999999) return false
  s.progress.coins += reward
  s.fieldwork[id] = 4
  return true
}

export function fieldHint(s, b, p) {
  if (!b || p.court || p.flying || Math.abs(p.y - b.home.y) > 4 ||
      (p.x - b.home.x) ** 2 + (p.z - b.home.z) ** 2 > 23 ** 2) return
  const phase = fieldStage(s, b.id)
  if (!phase) return s.zh ? '靠近巡行的居民交談' : 'Talk to a keeper on the terrace'
  if (phase === 2 && !b.quiet)
    return s.zh ? '退回中央星印旁，放輕腳步' : 'Step back to the seal and stay quiet'
  return fieldNotes[b.id].steps[phase - 1]?.[+s.zh]
}

export function fieldStory(a, s, { tr, line, choice, mark, back, action, leave, save, paid }) {
  const id = a.home.id, note = fieldNotes[id], v = voices[a.id]
  const phase = fieldStage(s, id)
  const title = tr(...note.title)
  const reward = note.gold + tr(' gold', ' 金幣')
  line(phase === 3 ? note.after : reports[a.event] ?? (s.night ? v.night : v.day),
    phase === 3 ? 'joy' : a.offDuty ? 'quiet' : 'nod')
  const resume = () => action(tr('Back to the terrace', '回到棲地'), leave)
  if (phase === 3) {
    choice('take', tr('Collect reward', '領取謝禮'), () => {
      if (!collectStudy(s, id)) {
        line(['Keep a little space in your purse. I’ll hold your reward.', '錢袋滿了。謝禮我先幫你留著。'])
        back()
        return
      }
      const ok = paid(a)
      line(note.after, 'joy')
      mark('+' + reward + (ok ? '' : tr(' · Session only', ' · 僅本次有效')))
      back()
      resume()
    }, title + ' · ' + reward)
  } else if (phase < 3) {
    choice('favor', title, () => {
      line(note.offer)
      if (!phase) {
        choice('take', tr('I’ll help', '交給我吧'), () => {
          if (!acceptStudy(s, id)) return
          const ok = save()
          line(note.steps[0], 'joy')
          mark(ok ? tr('Added to your spellbook', '已記入魔法書') : tr('Session only', '僅本次有效'))
          resume()
        }, reward)
      } else {
        mark(tr(...note.steps[phase - 1]))
        resume()
      }
      back()
    }, phase ? tr(...note.steps[phase - 1]) : tr('Field request', '棲地委託') + ' · ' + reward)
  }
  choice('ask', tr('What should I look for?', '我該留意什麼？'), () => {
    line(v.detail, 'quiet')
    const site = habitats.find((h) => h.home === a.home)
    for (const group of site.groups) {
      const animal = fauna[group.id]
      const [from, to] = animal.awake.map((h) => String(h).padStart(2, '0') + ':00')
      mark(tr(animal.en, animal.zh) + ' · ' + from + ' – ' + to)
    }
    back()
    resume()
  })
  resume()
}
