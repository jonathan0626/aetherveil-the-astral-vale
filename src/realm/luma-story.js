import { moonsail } from './valley.js'
import { chartStep, collectPrisms, rayNames } from './star-watch.js'

export function lumaStory(a, s, ui) {
  const { line, mark, back, choice, tr, save, leave, paid } = ui
  const part = () =>
    choice('back', tr('See you under the stars', '星空下再見'), leave, '16:00 – 08:00')
  const topic = () => {
    choice('ask', tr('Where do they go by day?', '天亮後，牠們會去哪裡？'), () => {
      line(
        [
          'Up where the air is warm. At dusk they skim the gardens for fireflies. At dawn, if I hold my globe still, sometimes a wing brushes my ear.',
          '往上飛，找暖和的氣流。黃昏牠們會貼著花圃追螢火蟲。清晨只要我穩穩托著這顆星球，有時就會有一片翅膀輕輕擦過耳尖。',
        ],
        'quiet',
      )
      back()
    })
  }
  if (!s.chart) {
    line(
      a.activity === 'walk'
        ? [
            'Walk a little way with me. There should be three shadows moving across the dome. Tonight the little one keeps losing the turn.',
            '陪我走一段吧。你看，圓頂上應該有三道影子。小的那隻，總是在轉彎時掉隊。',
          ]
        : [
            'The little ray follows the brightest light. It keeps circling my lantern while its parents climb. Could you show it a path home?',
            '小星海魟只會跟著最亮的光。爸媽都飛高了，牠還繞著我的燈打轉。可以幫牠照一條回家的路嗎？',
          ],
    )
    choice(
      'favor',
      tr('Light a path for the calf', '替幼魟點一條回家的路'),
      () => {
        s.chart = 'chart'
        line(
          [
            'Wake both prisms, then meet their beams at the brass dial in the middle. Turn each ring until its star rests under the north mark.',
            '先喚醒左右兩座稜鏡，再到中央的黃銅星盤，讓兩束光交會。轉動三道圓環，把每顆星都對準正上方的北辰。',
          ],
          'joy',
        )
        mark(save() ? chartStep(s) : tr('Session only', '僅本次有效'))
        part()
      },
      tr('Spell prisms ×2', '折光石 ×2'),
    )
  } else if (s.chart === 'called') {
    line(
      [
        'Did you see that first turn? Right between its parents, without a wobble! The margin of my chart is still blank. What shall we call the little one?',
        '你有看見牠轉彎嗎？正好從爸媽中間穿過去，一點也沒晃！星圖旁還空著一格，幫小傢伙取個名字吧。',
      ],
      'joy',
    )
    const full = s.stock.prism > 97
    mark(
      full
        ? tr('Make room for two spell prisms first.', '先在背包裡騰出兩顆折光石的空間。')
        : tr('Name the calf and take your gift', '為幼魟命名，收下謝禮'),
    )
    for (const [key, entry] of Object.entries(rayNames))
      choice(
        'name',
        tr(...entry.name),
        () => {
          if (!collectPrisms(s)) return
          s.rayName = key
          line(entry.reply, 'joy')
          mark(
            tr('Spell prisms ×2', '折光石 ×2') +
              (paid(a) ? '' : tr(' · Session only', ' · 僅本次有效')),
          )
          part()
        },
        tr(...entry.meaning),
      ).disabled = full
    part()
    return
  } else if (s.chart === 'kept') {
    const name = tr(...rayNames[s.rayName ?? 'comet'].name)
    line(
      s.hour < 8
        ? [
            name +
              ' nudged my globe at sunrise. If I hadn’t caught it, we’d be looking for a planet in the flowerbeds.',
            name + '清晨碰了碰我的星球。還好我接住了，不然現在就得在花圃裡找行星啦。',
          ]
        : [
            'See the little curl at the edge of the chart? That’s ' +
              name +
              '’s first loop. Touch the dial if you want to see the three of them fly again.',
            '看見星圖角落的小圈圈了嗎？那是' +
              name +
              '第一次翻身的軌跡。再摸一下星盤，牠們一家就會飛回來。',
          ],
    )
  } else {
    line(
      s.chart === 'ready'
        ? [
            'There. Two beams on the chart. Set each of the three stars under the north mark, then look to the south.',
            '好，兩道光都照到星圖了。把三顆星都轉到正上方的北辰底下，然後往南看。',
          ]
        : [
            'Look for the glass on either side of the courtyard. A glowing line on the stone means the prism is awake.',
            '找找廣場兩側的水晶。石磚上亮起一道光，就代表那座稜鏡醒了。',
          ],
    )
    mark(chartStep(s))
  }
  topic()
  part()
}

export function skyRumor(s, { choice, line, action, follow, tr, back }) {
  if (s.chart) return
  choice('stars', tr('What flew past the lamps?', '剛才掠過燈火的是什麼？'), () => {
    line([
      'A family of star rays. North of Hushbell, you’ll see blue flowers all the way to the observatory. Luma keeps watch from four until eight the next morning.',
      '是星海魟一家。從靜鈴修院往北，藍花會一路開到天文台。露瑪從下午四點守到隔天早上八點。',
    ])
    back()
    action(tr('Track Moonsail Observatory', '追蹤月帆天文台'), () => follow(moonsail))
  })
}
