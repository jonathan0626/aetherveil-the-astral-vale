import { sunpost, falls, village, mistfen } from './valley.js'
import { claimFen } from './fen-watch.js'
import { echoes } from './journey.js'
import { shift } from './street-life.js'
import { lumaStory, skyRumor } from './luma-story.js'
import { fieldStory } from './field-notes.js'
import { roadTalk } from './road-talk.js'
import { loomTalk } from './loom-talk.js'
import { orchardTalk, juniperOrchard } from './orchard-story.js'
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
    if (s.harvest === 'shared') return [
      'I left a cup for Pip. By the time he came back from his round, the bees had claimed it.',
      '我留了一杯給皮普。等他送完信回來，蜜蜂已經搶先喝了。',
    ]
    if (s.harvest === 'delivery') return [
      'Is that Bram’s seal on the stopper? I could smell those apples from across the square.',
      '壺塞上是伯朗的印記嗎？我在廣場另一頭就聞到蘋果香了。',
    ]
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
  if (a.loom) return loomTalk(a, s, ui)
  if (a.keeper) return roadTalk(a, s, ui)
  if (a.field) return fieldStory(a, s, ui)
  if (a.id === 'luma') return lumaStory(a, s, ui)
  if (a.id === 'bram') return orchardTalk(a, s, ui)
  const { line, mark, back, choice, action, tr, follow, leave } = ui
  if (a.id === 'reed') {
    if (s.fen === 'heard') {
      line([
        'I heard a third voice out there. Was that you? Even the shy one turned to listen.',
        '方才我聽見第三個聲音。是你吧？連那隻怕生的都轉過頭來了。',
      ])
      choice(
        'take',
        tr('Whistle their reply', '吹給鶴羽聽'),
        () => {
          if (!claimFen(s)) {
            mark(tr('Make room for two shards.', '請先騰出兩份星砂的空間。'))
            return
          }
          line(
            [
              'That’s them. Take these two shards. I found one in each hoofprint on the bank.',
              '就是這個調子。送你兩粒星砂，我在岸上兩個蹄印裡各撿了一粒。',
            ],
            'joy',
          )
          mark(
            tr('Shards +2', '星砂 +2') + (ui.paid(a) ? '' : tr(' · Session only', ' · 僅本次有效')),
          )
          back()
        },
        tr('2 shards', '星砂 ×2'),
      )
    } else if (s.fen === 'kept') {
      line(
        [
          'They know your whistle now. Yesterday I tried it. Both of them went right on eating.',
          '牠們認得你的哨聲了。昨天我也試了一次，結果兩隻都只顧著吃草。',
        ],
        'joy',
      )
    } else if (a.activity === 'walk' || a.activity === 'rest') {
      line([
        'Come along the bank with me. When one stag drinks, the other keeps an ear turned to the trail.',
        '陪我沿岸走一段吧。一隻鹿低頭喝水時，另一隻總會把耳朵轉向小徑。',
      ])
    } else {
      line(
        s.hour < 12
          ? [
              'Hear that through the mist? They call across the water before the first drink.',
              '聽見霧裡的聲音了嗎？牠們喝第一口水前，總要先隔著水面打聲招呼。',
            ]
          : [
              'Wait for the wind to drop. When the little bells go quiet you can hear both stags.',
              '等風小些。等樹上的鈴鐺靜下來，就能聽見兩隻鹿的聲音了。',
            ],
      )
    }
    choice('ask', tr('How can I answer them?', '怎麼回應鹿鳴？'), () => {
      line([
        'Try the whistle in the middle of the hide. Watch for three calls, left or right. Play them back in order, then come and tell me.',
        '去試試亭子中央的蘆哨。看清楚三聲鹿鳴各自來自左岸或右岸，依序吹回去，再來告訴我。',
      ])
      back()
    })
    choice('back', tr('See you at the bank', '水邊見'), leave, shift(a))
    return
  }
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
  // Let Juniper finish the handoff before asking about Pip's letter.
  // Keep other topics reachable even when the player's purse is full.
  if (a.id === 'juniper' && s.harvest === 'delivery') {
    juniperOrchard(a, s, ui)
    choice('ask', tr('Can I ask you something else?', '可以問件別的事嗎？'), () => {
      line([
        'Of course. Hold this end of the ribbon while I tie up the flowers.',
        '當然。幫我拉住緞帶的這一頭，我把花束綁好。',
      ])
      streetTopics(a, s, ui)
      back()
    })
  } else streetTopics(a, s, ui)
  choice('back', tr('See you around', '改天見'), leave, shift(a))
}

function letterTopic(a, s, ui) {
  const { line, mark, back, choice, action, tr, save, follow } = ui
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
  if (s.mail?.phase !== 'carrying') return
  const seal = postage[a.id]
  const petal = seal === 'petal'
  const label = seal
    ? tr('About Pip’s letter…', '關於皮普的家書……')
    : tr('Is the letter ready to post?', '這封信可以寄了嗎？')
  choice('favor', label, () => {
    if (!seal) line(postageHint(s.mail))
    else if (s.mail[seal])
      line(
        petal
          ? ['The petal is safe between the folds. Can you smell it?', '花瓣就夾在摺痕裡。聞到花香了嗎？']
          : ['The light is still there. See the spark under the wax?', '燈火還亮著呢。看到封蠟底下的光了嗎？'],
      )
    else
      line(
        petal
          ? [
              'I saved a violet for Pip’s sister. Shall we tuck it in?',
              '我為皮普的姊姊留了一朵紫羅蘭。把它夾進信裡好嗎？',
            ]
          : [
              'A little lantern light will keep the wax warm. Shall I seal it?',
              '一點燈火能讓封蠟留住暖意。要我幫你封上嗎？',
            ],
      )
    detail()
    if (seal && !s.mail[seal]) {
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
    back()
    route()
  })
}

function postageHint({ petal, flame }) {
  if (petal && flame)
    return [
      'Flowers and lantern light. You’ve packed the whole market into one envelope! Off to Dawnwing.',
      '花香和燈火都齊了。你把整座市集都裝進信封啦！可以送去晨翼驛站了。',
    ]
  if (petal)
    return [
      'You can post it now, or catch Wick between 17:00 and 07:00. A little light adds eight gold.',
      '現在就能寄了。想再多賺八枚金幣，就在傍晚五點到清晨七點之間找燈芯借一點燈火。',
    ]
  if (flame)
    return [
      'It’s ready. If you have time, Juniper keeps flowers from 06:00 to 20:00. A petal adds eight gold.',
      '可以寄了。若還有空，早上六點到晚上八點可以向杜松要一片花瓣，再多賺八枚金幣。',
    ]
  return [
    'You can post it now. Juniper has flowers until 20:00 and Wick brings light from 17:00 to 07:00. Each adds eight gold.',
    '現在就能寄了。杜松照料花草到晚上八點，燈芯從傍晚五點巡夜到清晨七點。每多一份心意，郵資就加八枚金幣。',
  ]
}

function streetTopics(a, s, ui) {
  const { line, back, choice, action, tr, follow } = ui
  if (a.id === 'pip' || s.mail?.phase === 'carrying') letterTopic(a, s, ui)
  if (a.id === 'pip') return skyRumor(s, ui)
  if (a.id === 'juniper' && s.harvest !== 'delivery') juniperOrchard(a, s, ui)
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
  if (a.id === 'wick' && s.fen !== 'kept') {
    choice('fen', tr('Who lit the jade lamps?', '青色的燈是誰點的？'), () => {
      line([
        'Reed keeps those burning. Look southwest from Starwhale Bay and follow the bells. The ranger walks the bank from five until ten at night.',
        '是鶴羽。從星鯨灣往西南看，跟著鈴聲走。每天清晨五點到晚上十點，他都在巡澤。',
      ])
      back()
      action(tr('Track Mistbell Fen', '追蹤霧鈴澤'), () => follow(mistfen))
    })
  }
}
