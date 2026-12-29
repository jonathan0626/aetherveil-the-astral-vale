import { returnSpool } from './windweave.js'

const voices = {
  iri: {
    day: ['Hold this silk up to the sun. See those little knots? Each one is a gust I caught at dawn.',
      '把這縷絲對著太陽看。看見小小的結了嗎？每一個都是我清晨捉到的風。'],
    night: ['I weave by ear after dark. When the threads sing in tune, the kite will fly straight.',
      '天黑了就用耳朵織。每根絲的音都準了，風箏才飛得直。'],
    chat: ['I’m teaching Kestrel the call. He always wants to start with the loudest bell.',
      '我在教風隼怎麼喚醒雙魟。他老是想先敲最響的那個鈴。'],
    bells: ['Weave the old pattern. Ring west, then east, then the middle bell. Look up for a pair of ray kites.',
      '照老織法走。先敲西邊的鈴，再敲東邊，最後才是中間。然後抬頭看，雙魟就起飛了。'],
    visit: ['See the smaller one? Its wings are made from scraps of the first. I never waste good silk.',
      '看到小的那隻了嗎？牠的翅膀是拿大風箏剩下的布縫的。好絲一寸都不能浪費。'],
    lost: ['Kestrel’s spool? Look by the Silk Mill to the west. The breeze there can unpick a whole sleeve.',
      '風隼的線軸？去西邊的緋絹風磨找找。那裡的風，一吹就能拆掉我整隻袖子。'],
    found: ['That’s my knot! Hand the spool to Kestrel on the east side of the tower.',
      '這是我打的結！把線軸交給塔東側的風隼吧。'],
    home: ['I sewed Kestrel a pocket with two buttons. Let’s see the wind steal his spool now.',
      '我替風隼縫了個口袋，還多釘一顆鈕扣。這下看風怎麼偷走他的線軸。'],
  },
  kestrel: {
    day: ['See the frayed end here? The west wind owes me a spool. And half a glove.',
      '瞧這截毛邊。西風欠我一個線軸，還有半隻手套。'],
    night: ['The wind shifts at dusk. I fly the last letters out by starlight.',
      '入夜風向就變了。我靠星光，把最後幾封信送出去。'],
    chat: ['Iri says I’m all thumbs. Let’s see her tie a knot in a gale!',
      '伊璃說我手笨。哪天換她在狂風裡打個結試試！'],
    bells: ['Iri drilled this into me. To fly the twin kites, start west, cross to the east, finish in the middle.',
      '伊璃要我倒背如流。想讓雙魟起飛，從西鈴起，跨到東鈴，再回到中鈴。'],
    visit: ['Did you see that turn? I could shave a whole hour off the mail run if I could bank like that.',
      '看到牠轉彎了嗎？我要是會這招，送一趟信就能省下一小時。'],
    lost: ['I dropped it at the Silk Mill. Follow the road west for about 450 metres. I’ll wait here.',
      '我的線軸落在緋絹風磨了。從這裡沿路往西走約四百五十公尺。我在這兒等你。'],
    found: ['That little nick in the rim… I’d know my spool anywhere!',
      '邊上那個小缺口……是我的線軸！我一眼就認得。'],
    home: ['The line’s tight again. First letter out is for Iri. Don’t tell her it only went across the courtyard.',
      '線拉緊了！第一封信寄給伊璃。別告訴她，這趟只飛過了廣場。'],
  },
}

// Hints never start a quest. Only the courier can take the spool, and only
// after the player explicitly chooses to give it back.
export function loomTalk(a, s, { tr, line, choice, action, mark, paid, leave, back }) {
  const v = voices[a.id], courier = a.id === 'kestrel'
  const called = s.windweave & 1, found = s.windweave & 2, returned = s.windweave & 4
  const greeting = a.activity === 'chat' ? v.chat : s.night ? v.night : v.day
  const resume = () => action(tr('Back to the spire', '回到天塔'), leave)
  const spool = returned ? v.home : found ? v.found : v.lost
  line(courier && (found || returned) ? spool : greeting, 'joy')
  if (courier && found && !returned) {
    choice('take', tr('Return the spool', '歸還線軸'), () => {
      const prize = returnSpool(s)
      if (prize === false) {
        line(['Keep it until you have room for the reward.', '等錢袋騰出空間，再把線軸交給我吧。'])
      } else if (prize) {
        const saved = paid(a)
        line(v.home, 'joy')
        mark('+' + prize + tr(' gold', ' 金幣') + (saved ? '' : tr(' · Session only', ' · 僅本次有效')))
      } else return
      back()
      resume()
    })
  } else if (!courier || !returned) {
    choice('ask', returned ? tr('Is the spool safe?', '線軸收好了嗎？') :
      found ? tr('Whose spool is this?', '這是誰的線軸？') : tr('A missing spool?', '線軸不見了？'), () => {
      line(spool)
      back()
      resume()
    })
  }
  choice('stars', called ? tr('Did you see the kites?', '看見雙魟了嗎？') : tr('Why three bells?', '為什麼有三個鈴？'), () => {
    line(called ? v.visit : v.bells, 'quiet')
    back()
    resume()
  })
  resume()
}
