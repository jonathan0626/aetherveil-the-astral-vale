import { orchard, village } from './valley.js'
import { finishedPress, pressNote, settlePress } from './orchard-life.js'
import { shift } from './street-life.js'

export function orchardTalk(a, s, ui) {
  const { line, mark, choice, action, tr, leave, paid, save, follow, back } = ui
  const part = () => choice('back', tr('See you tomorrow', '明天見'), leave, shift(a))
  if (s.harvest === 'fed') {
    line(
      [
        'See the white curl on that horn? That’s Flit. He’ll leave a mouthful for his sister. Now, who gets the juice?',
        '看見角尖那一抹白了嗎？那是飛絮。牠總會留一口給妹妹。好啦，這壺果汁要給誰呢？',
      ],
      'joy',
    )
    choice(
      'take',
      tr('Brew a batch for the road', '釀成藥水，帶在路上'),
      () => {
        if (!settlePress(s, 'bottled')) return
        line(
          [
            'Two drops of ember oil, a twist of peel. Stand upwind when you open it.',
            '滴兩滴焰油，擰一片果皮。開瓶記得站在上風處啊。',
          ],
          'joy',
        )
        mark(
          tr('Ember elixir ×2', '熾焰藥水 ×2') +
            (paid(a) ? '' : tr(' · Session only', ' · 僅本次有效')),
        )
        part()
      },
      s.stock.elixir > 97 ? tr('Bag full', '背包已滿') : tr('Elixirs ×2', '熾焰藥水 ×2'),
    ).disabled = s.stock.elixir > 97
    choice(
      'deliver',
      tr('Take it to Juniper', '把果汁送給杜松'),
      () => {
        if (!settlePress(s, 'delivery')) return
        line([
          'She’ll be in Lamplight until eight tonight. Give her the jug upright, please. Last time she had to wash the flowers.',
          '她會在暮燈市集待到晚上八點。拜託，果汁壺要拿正。上次她連花都得洗。',
        ])
        mark(save() ? pressNote(s) : tr('Session only', '僅本次有效'))
        action(tr('Track Lamplight', '追蹤暮燈市集'), () => follow(village))
        part()
      },
      tr('35 gold on delivery', '送達得 35 金幣'),
    )
    part()
    return
  }
  if (s.harvest === 'delivery') {
    line([
      'Look for a little lamb with an armful of flowers. Juniper sets up at six in the morning.',
      '找那隻捧著一大束花的小羊。杜松早上六點就出來了。',
    ])
    action(tr('Track Lamplight', '追蹤暮燈市集'), () => follow(village))
  } else if (finishedPress(s)) {
    line(
      s.harvest === 'shared'
        ? [
            'Juniper sent me a thank-you bouquet. The rams thanked her too. All that’s left is the ribbon.',
            '杜松送來一束花當謝禮。岩羊也很感激她，你看，吃得只剩緞帶。',
          ]
        : [
            'That peel you left behind? I planted the pips along the lane. Come spring we’ll have a whole row.',
            '上回榨汁留下的果籽，我全種在小路旁。等春天到了，就有一整排新芽。',
          ],
    )
  } else {
    line(
      s.harvest === 'pressed'
        ? [
            'Good. The juice is ours, but the pulp belongs to the rams. Empty your basket into the stone trough.',
            '好香。我們喝果汁，岩羊吃果渣。把籃裡的果渣倒進西邊的石槽吧。',
          ]
        : s.harvest === 'basket'
          ? [
              'Into the press with them. I’ll catch the first drop in this cup.',
              '把這些蘋果倒進榨汁機吧。我拿杯子來接第一滴。',
            ]
          : a.x < orchard.x - 7
            ? [
                'Watch the two on the bank. They know the sound of this basket better than they know my voice.',
                '瞧瞧坡上的那兩隻。牠們聽果籃晃動的聲音，比聽我的聲音還靈。',
              ]
            : s.hour < 12
              ? [
                  'The sweetest apples drop before dawn. Pick a basket under the copper tree. I’ll show you the press.',
                  '最甜的蘋果天亮前就落地了。去銅紅色的樹下撿一籃，我教你榨汁。',
                ]
              : [
                  'That wheel has been turning since my grandfather planted the orchard. Shall we try it with a basket of wind apples?',
                  '從祖父種下第一棵樹起，這水車就轉個不停。來榨一籃風蘋果吧？',
                ],
    )
    mark(pressNote(s))
  }
  choice('ask', tr('Why do the rams come here?', '岩羊為什麼會來這裡？'), () => {
    line([
      'Their mother waited by the trough every morning. The twins still come when I cross the yard. Give them space if they start locking horns.',
      '牠們的媽媽每天早晨都在槽邊等。現在我一走過院子，這對雙胞胎也會跑來。遇到牠們頂角，記得退遠些。',
    ])
    back()
  })
  part()
}

export function juniperOrchard(a, s, ui) {
  const { line, mark, choice, action, tr, paid, follow, back } = ui
  if (s.harvest === 'delivery') {
    choice(
      'deliver',
      tr('Hand over Bram’s apple juice', '交給她伯朗的蘋果汁'),
      () => {
        if (!settlePress(s, 'shared')) return
        line(
          [
            'Still cold! I’ll pour a cup for Pip before his next round. Here, you’ve earned this.',
            '還冰著呢！趁皮普下趟出門前，給他留一杯。來，這是你的跑腿費。',
          ],
          'joy',
        )
        mark(
          tr('35 gold received', '金幣 +35') +
            (paid(a) ? '' : tr(' · Session only', ' · 僅本次有效')),
        )
        back()
      },
      s.progress.coins > 999964 ? tr('Purse full', '錢袋已滿') : tr('35 gold', '35 金幣'),
    ).disabled = s.progress.coins > 999964
  } else if (!finishedPress(s)) {
    choice('orchard', tr('Where do these apples grow?', '這些蘋果是哪裡來的？'), () => {
      line([
        'Follow the orchard lights beyond Tidebell. Bram works the mill from six in the morning until eight at night. He’ll trade you a drink for a hand with the press.',
        '過了潮音鐘庭，跟著果園的燈走。早上六點到晚上八點，伯朗都在水車屋附近。幫他榨果汁，就有好喝的。',
      ])
      back()
      action(tr('Track Amberwind Orchard', '追蹤琥珀果園'), () => follow(orchard))
    })
  }
}
