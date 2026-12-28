import { sunpost, falls, village } from './valley.js'
import { echoes } from './journey.js'
import { shift } from './street-life.js'
import { postage, received, pay, acceptLetter, addSeal, postText } from './dawn-mail.js'

const lantern = echoes.find((n) => n.id === 'lantern')

function smallTalk(a, s) {
  if (a.id === 'pip') {
    if (received(s))
      return [
        'My sister wrote back! She still draws a bird instead of signing her name.',
        '姊姊回信了！她還是老樣子，落款只畫一隻小鳥。',
      ]
    if (s.mail)
      return [
        'The envelope is warm. That means it remembers the way to Dawnwing.',
        '信封還是溫的。這表示它還記得往晨翼驛站的路。',
      ]
    if (a.activity === 'chat')
      return [
        'Juniper says the ridge is still under snow. I wish I could send spring up there.',
        '杜松說山脊上還在下雪。要是能把春天也寄去就好了。',
      ]
    if (a.activity === 'work')
      return [
        'Three letters for the inn. This fourth one is for my sister, up on the ridge.',
        '三封給旅店。還剩這一封，是寫給山上姊姊的。',
      ]
    return s.hour < 12
      ? [
          'First round of the day! I’ve got one envelope that won’t fit in any door on this street.',
          '今天第一趟！有一封信，這條街的門縫全都塞不進去。',
        ]
      : [
          'I’ve walked this street twice looking for a traveller headed northeast. How far are you going?',
          '我已經繞了兩圈，想找個往東北走的人。你今天打算走多遠？',
        ]
  }
  if (a.id === 'juniper') {
    if (a.activity === 'chat')
      return [
        'Pip keeps asking what spring smells like. His sister lives above the snow line.',
        '皮普一直問我春天是什麼氣味。他姊姊住在雪線上頭呢。',
      ]
    if (a.activity === 'work')
      return [
        'Pinch off the tired blooms. Tomorrow the bees will have twice as many to visit.',
        '摘掉垂下來的殘花吧。明天蜜蜂就有兩倍的花可以逛了。',
      ]
    return s.hour < 11
      ? [
          'Feel the dew on these petals. A little of it keeps a pressed flower soft.',
          '摸摸花瓣上的露水。留一點，壓進書裡也不會碎。',
        ]
      : [
          'I save the smallest flowers for letters. They travel better than roses.',
          '我把最小的花留給寫信的人。它們比玫瑰更耐得住遠行。',
        ]
  }
  if (s.hour >= 5 && s.hour < 7)
    return [
      'Watch the east roofs. When the tiles turn pink, I can put my lantern away.',
      '看東邊的屋頂。瓦片一泛紅，我就能把燈收起來了。',
    ]
  if (a.activity === 'work')
    return [
      'Hear the wick crackle? A single drop of rain got in. Hold the glass steady.',
      '聽見燈芯劈啪響了嗎？混進了一滴雨。替我扶穩燈罩。',
    ]
  return [
    'The last lamp stays lit until the last traveller gets home. You’re still out, so here I am.',
    '最後一盞燈要等最後一個旅人回家才能熄。你還在外頭，我也一樣。',
  ]
}

export function streetStory(a, s, ui) {
  const { line, mark, back, choice, action, tr, save, follow, leave } = ui
  if (a.id === 'lark') {
    if (received(s)) {
      line([postText({ ...s, zh: false }), postText({ ...s, zh: true })], 'joy')
    } else if (s.mail) {
      line([
        'I know that crooked little stamp! Pip still puts it on with his left paw. Slip the letter into the winged box under the copper roof and watch the sky.',
        '歪歪的郵票！皮普還是習慣用左手貼呢。把信投進銅屋頂下的翼形信箱，記得抬頭看。',
      ])
    } else {
      line([
        'My brother Pip delivers the mail down in Lamplight. If you see a red panda with a satchel there, tell him I’m still saving him a window seat.',
        '我弟弟皮普在暮燈市集送信。看見背郵包的小熊貓，請跟他說，窗邊的位置我還替他留著。',
      ])
    }
    choice('ask', tr('Why fold the letters into birds?', '為什麼把信摺成鳥？'), () => {
      line([
        'Pip and I once lost a whole bag of letters to a gust of wind. We spent winter teaching the paper how to find its way home.',
        '有一年，山風把我和皮普的一整袋信都吹散了。我們花了一個冬天，教這些紙自己飛回家。',
      ])
      back()
    })
    choice('back', tr('Safe flights', '一路順風'), leave, shift(a))
    if (!s.mail || received(s))
      action(tr('Track Lamplight Market', '追蹤暮燈市集'), () => follow(village))
    return
  }
  line(smallTalk(a, s))
  const route = () => action(tr('Track Dawnwing Post', '帶路至晨翼驛站'), () => follow(sunpost))
  const detail = () => {
    const bits = [tr('Letter for the ridge', '寄往山上的家書')]
    if (s.mail.petal) bits.push(tr('Petal', '花瓣'))
    if (s.mail.flame) bits.push(tr('Ember', '燈火'))
    bits.push(pay(s) + tr(' gold', ' 金幣'))
    mark(bits.join('  ·  '))
  }
  const changed = () => {
    detail()
    if (!save()) mark(tr('Session only', '進度僅保留到本次遊戲結束'))
    back()
    route()
  }
  if (a.id === 'pip' && !s.mail) {
    choice(
      'favor',
      tr('Who’s the letter for?', '這封信要寄給誰？'),
      () => {
        line([
          'My sister watches the morning mail at Dawnwing Post. Would you put this in the winged box there? Juniper and Wick might tuck something in before you leave.',
          '姊姊在晨翼驛站等早班郵袋。能幫我把信投進那裡的翼形信箱嗎？出發前，也可以問問杜松和燈芯想捎些什麼。',
        ])
        choice(
          'take',
          tr('Carry the letter', '接下家書'),
          () => {
            if (!acceptLetter(s)) return
            line(
              [
                'Thank you. Past Zephyr Anchorage, follow the ridge northeast. Look for the copper roof.',
                '謝了。過了風帆空港，沿山脊往東北走。看見青銅色的屋頂就是了。',
              ],
              'joy',
            )
            changed()
          },
          tr('24 gold · up to 40', '24 金幣 · 最多 40'),
        )
        back()
      },
      tr('A letter home', '一封家書'),
    )
  }
  if (s.mail?.phase === 'carrying') {
    detail()
    if (a.id === 'pip')
      choice('ask', tr('Who else can help?', '誰還能幫上忙？'), () => {
        line([
          'Juniper has flowers until 20:00. Wick brings a light from 17:00 to 07:00. Either would add eight gold to the postage. You can also go straight to the post.',
          '杜松會在街上照料花草到晚上八點。燈芯從傍晚五點巡夜到清晨七點。每多一份心意，郵資就加八枚金幣。直接送去也好。',
        ])
        back()
        route()
      })
    else if (!s.mail[postage[a.id]]) {
      const petal = a.id === 'juniper'
      choice(
        'take',
        petal
          ? tr('Press a petal into the letter', '在信裡夾一片花瓣')
          : tr('Seal the letter with firelight', '在信封上留一點燈火'),
        () => {
          if (!addSeal(s, a.id)) return
          line(
            petal
              ? [
                  'One small petal, right in the fold. She’ll smell the market when she opens it.',
                  '這片小小的，剛好夾進摺痕。她一拆信就能聞到市集的花香。',
                ]
              : [
                  'A spark under the wax. It will wait until she breaks the seal to shine.',
                  '把火星封在蠟底下。等她拆開封口，才會亮起來。',
                ],
            'joy',
          )
          changed()
        },
        tr('+8 gold', '+8 金幣'),
      )
    }
  }
  if (a.id !== 'pip') {
    const flower = a.id === 'juniper'
    choice(
      'ask',
      flower
        ? tr('Where do you gather mint?', '哪裡採得到薄荷？')
        : tr('Why is one lamp silent?', '哪盞燈不會響？'),
      () => {
        line(
          flower
            ? [
                'The purple patch left of Moonveil Falls. Fennel brews the leaves by day and the flowers after dark.',
                '月瀑水簾左邊的紫花叢。白天採葉，夜裡摘花，茴香會替你調成補給。',
              ]
            : [
                'Try Resonance under the north garland. Rowan listens for that bell every night.',
                '北街那串燈下，試試星鈴共鳴。梟爺每晚都會聽那聲鈴響。',
              ],
        )
        back()
        action(
          flower
            ? tr('Track Moonveil Falls', '追蹤月瀑洞窟')
            : tr('Track the north street', '追蹤市集北街'),
          () => follow(flower ? falls : lantern),
        )
      },
    )
  }
  choice('back', tr('See you around', '改天見'), leave, shift(a))
  if (s.mail?.phase === 'carrying') route()
}
