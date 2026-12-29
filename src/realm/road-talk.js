import { lit, nextStar, stepHint, joinStars, reward } from './star-trails.js'

// Nothing is spent on a wrong answer. The artisan's clue points to a scene
// on this very route, and the player can always consult the chart again.
export const riddles = {
  marlow: {
    day: ['If I tune the harp before the lamps go out, I can still hear the market in the strings.',
      '趁街燈還沒熄，把琴調好。弦上就會多留一點市集的聲音。'],
    night: ['I hum the bridge note to keep the strings warm. Sit with me a moment.',
      '夜裡我會哼長橋的曲子，讓弦暖著。來，陪我坐一會兒。'],
    question: ['My harp lost two notes. Where did you find the little bells that carry them?',
      '琴上少了兩個音。你在哪裡找到藏著它們的小鈴？'],
    choices: [['In the orchard and the mill', '果園和磨坊'], ['By the banners and the lamps', '橋旗與街燈下'], ['Under the ice', '冰面下']],
    correct: 1,
    clue: ['One sways above the water. The other lights the street.', '一個在水上飄，另一個替夜歸的人照路。'],
    after: ['There. The wind can play all four strings again.', '聽，四條弦都響了。風又能自己彈完整首曲子了。'],
  },
  fia: {
    day: ['The sun shows every scratch. I set the mirror aside and let my ears do the looking.',
      '白天連最細的刮痕都看得見。先收起鏡子，讓耳朵替眼睛看一會兒。'],
    night: ['The moon is at work, so I am too. Would you hold that edge for me?',
      '月亮上工，我也該忙了。能替我扶著那端嗎？'],
    question: ['The silver fog left no footprints. How did you cross the basin?',
      '銀霧裡沒有留下腳印。你是怎麼穿過水庭的？'],
    choices: [['Starstep', '星隙瞬移'], ['Wildbloom', '繁花之息'], ['Resonance', '星鈴共鳴']],
    correct: 0,
    clue: ['For a heartbeat you stood on neither bank.', '有那麼一瞬間，兩岸都找不到你。'],
    after: ['A step between two places. That is where the mirror keeps its moon.',
      '在那一步的空隙裡，我找到了鏡子藏起來的月亮。'],
  },
  ori: {
    day: ['Look above the roost. Before the bird takes flight, the shadow opens its wings.',
      '看巢頂。鳳凰起飛前，先張開翅膀的是影子。'],
    night: ['Ink freezes on this ledge. Tonight I’m binding the pages by hand.',
      '崖上的墨水一入夜就結冰。今晚只能先把書頁縫起來。'],
    question: ['I have a blank beside the drawing of the hare. What brought it out of hiding?',
      '霜穗兔旁邊還有一行空白。你放了什麼，才讓牠探出頭來？'],
    choices: [['A wind apple', '風蘋果'], ['Moon mint', '月夜花'], ['Winter clover', '雪地苜蓿']],
    correct: 2,
    clue: ['Niva kept it beneath the snow, in the western bed.', '雪芮把它留在西側的雪地草床裡。'],
    after: ['Under the long ears I’ll write your name, in gold.', '我要用金墨把你的名字寫在那雙長耳朵下。'],
  },
  fern: {
    day: ['The wing scales on my sleeves turn to thread in the sun. Try pulling one.',
      '衣袖沾了些蝶粉，太陽一曬就成了細線。你拉拉看。'],
    night: ['I turn the lamps down at dusk so the butterflies can find the moon.',
      '黃昏我會把燈芯調暗，讓蝴蝶找得到月亮。'],
    question: ['Follow the jewelwing in your memory. Which way did it carry the pollen?',
      '想想蜂鳥飛過花叢的樣子。牠把金粉送往哪個方向？'],
    choices: [['East to west', '由東往西'], ['West to east', '由西往東'], ['Straight up', '直往上飛']],
    correct: 1,
    clue: ['You opened the orchid on the sunset side first.', '你先撥開了日落那側的蘭花。'],
    after: ['I’ll weave that flight into the hem. See how the silk catches the light?',
      '我把牠飛過的路織進衣襬了。看，絲線也會拍翅膀。'],
  },
  tavi: {
    day: ['Sun through a single drop makes a fine cutting tool. Mind your fingers.',
      '讓陽光穿過一滴水，就有了一把好刻刀。小心手指。'],
    night: ['When the wheel goes quiet I rub the lenses with a bit of apple peel.',
      '日輪安靜下來，我就拿一小片蘋果皮擦亮鏡片。'],
    question: ['The apple press gave you juice. Who got the pulp?', '果汁倒進瓶子了，果渣留給了誰？'],
    choices: [['The orchard twins', '果園的岩羊雙胞胎'], ['The letter bird', '送信的鳥'], ['The kite', '巡山的隼']],
    correct: 0,
    clue: ['Two pairs of horns, waiting at the western trough.', '西側食槽旁，有兩對角在等你。'],
    after: ['Two little suns for two little horns. I’ll be sure to save them an apple.',
      '兩顆小太陽，一對小羊角。下回我也留顆蘋果給牠們。'],
  },
  nori: {
    day: ['New paper likes dry hands. I stack the petals here before the evening tide.',
      '碰新紙前手要擦乾。傍晚漲潮前，我會把燈瓣疊好。'],
    night: ['Once I let a lantern go, the current finishes the last fold for me.',
      '紙燈一放手，水流就會替我摺好最後一道摺痕。'],
    question: ['Where did you stand to set the lanterns free?', '你站在哪裡放飛祈願燈？'],
    choices: [['By the bell', '潮音鐘下'], ['In the water', '水裡'], ['On the golden lotus', '棧道的金蓮上']],
    correct: 2,
    clue: ['Its petals are set into the boards and never close.', '花瓣嵌在木板裡，入夜也不會合上。'],
    after: ['There goes your wish. The stars will keep it dry.', '看，你的願望飄上去了。星星會替它遮雨的。'],
  },
  brine: {
    day: ['The bay is quiet enough to hear a newt blink. I save the big horn for dusk.',
      '海灣安靜得能聽見蠑螈眨眼。大號角就留到日落再吹。'],
    night: ['A deer answered my first whistle tonight. The whale took a little longer.',
      '今晚第一聲哨音，鹿先回了我。鯨稍微慢了一點。'],
    question: ['The deer called three times. How many phrases did the whale sing back?',
      '鹿鳴有三聲。那麼鯨的歌裡有幾段要你回唱？'],
    choices: [['One', '一段'], ['Two', '兩段'], ['Four', '四段']],
    correct: 1,
    clue: ['One for the outward tide. One to bring you home.', '一段送你出海，一段帶你回家。'],
    after: ['When it circles the bay again, play it a song of your own.',
      '下次牠游回灣裡，試著吹一段你自己的鯨歌。'],
  },
  rivet: {
    day: ['The sky spring rattles the railing. The jade one makes the whole bridge sing.',
      '天青泉把欄杆震得咯咯響。翡翠泉一開，整座橋都會唱歌。'],
    night: ['I count the swifts before I put my tools away. One always sleeps inside the wheel.',
      '收工前我要數一遍雨燕。總有一隻愛在輪子裡打盹。'],
    question: ['Three springs here, two wing seals at Frostveil. What did you align at Moonsail?',
      '這裡有三道泉，霜蝶迴廊有兩枚翼印。到了月帆天文台，你校準的是什麼？'],
    choices: [['The astrolabe', '中央星盤'], ['The water wheel', '水車'], ['The harp', '風琴']],
    correct: 0,
    clue: ['Both prisms pointed to it. A little ray followed its light.', '兩面稜鏡都朝著它。小星魟跟著它的光回了家。'],
    after: ['A whole river in the sky. I can finally put my wrench down.',
      '整條河都流到天上去啦。我終於可以把扳手放下了。'],
  },
}

export function roadTalk(a, s, { tr, line, choice, action, mark, paid, openStars, lookUp, back }) {
  const k = a.keeper, tale = riddles[k.id], next = nextStar(s, k)
  const prize = '+' + reward(k) + tr(' gold', ' 金幣')
  const title = k.sign[+s.zh]
  const progress = k.stops.filter(site => lit(s, site)).length + '/' + k.stops.length
  const joined = s.skies?.has(k.id)
  const chart = () => choice('stars', tr('Star trails', '星路手札'), () => openStars(next ?? k.home),
    title + ' · ' + progress)
  const gaze = () => action(tr('Look up at ', '仰望') + title, () => lookUp(k.home))
  function quiz() {
    line(tale.question)
    tale.choices.forEach((label, i) => choice('ask', tr(...label), () => {
      if (i !== tale.correct) {
        line(tale.clue, 'quiet')
        back()
        action(tr('Try again', '再答一次'), quiz)
      } else if (joinStars(s, k)) {
        const saved = paid(a)
        line(tale.after, 'joy')
        mark(title + ' · ' + prize + (saved ? '' : tr(' · Session only', ' · 僅本次有效')))
        chart()
        gaze()
      } else {
        line(['Make some room in your purse. I’ll keep your reward safe.', '先騰點錢袋空間，謝禮我替你留著。'])
        back()
      }
    }))
    back()
  }
  line(joined ? tale.after : s.night ? tale.night : tale.day, a.offDuty ? 'quiet' : 'nod')
  if (next) {
    choice('ask', tr('What should I look for?', '下一站有什麼線索？'), () => {
      const hint = stepHint(s, next)
      line([hint, hint], 'quiet')
      back()
      action(tr('Show trail', '查看星路') + ' · ' + title, () => openStars(next))
    }, tr(next.en, next.zh))
  }
  chart()
  if (joined) gaze()
  else if (!next) action(tr('Answer the riddle', '解開星謎') + ' · ' + prize, quiz)
}
