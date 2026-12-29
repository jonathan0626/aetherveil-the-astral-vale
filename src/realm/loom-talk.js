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
    feeding: ['A pinch for her, one for the soil. Come spring, she brings her chicks to the shoots.',
      '一撮餵牠，一撮留給土。等春天發了芽，牠就帶小雉回來了。'],
    wild: ['Those scarlet feathers turn to needles on the west road. Here, she lets me weave the ones she sheds.',
      '西邊路上的緋翎雉會把尾羽當針射。在這兒，這孩子會把換下來的羽毛留給我織布。'],
    secret: ['Once the twin kites fly, go southeast of the Silk Mill after dark. Follow the fine silver threads.',
      '雙魟升空後，等入夜去緋絹風磨東南邊。順著銀絲走，腳步放輕些。'],
    bond: ['That little moth patched my whole sail last night. A silver seam in every tear.',
      '昨夜你的小蛾把我整面帆都補好了。你看，每道裂口都縫著一線銀光。'],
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
    feeding: ['Hear that tapping? He knocks on the stones to bring the ants up. I lift the stone, he gets supper.',
      '聽到叩叩聲了嗎？牠敲石頭把螞蟻引出來。我幫牠翻開石頭，晚餐就有了。'],
    wild: ['He rolls up for a nap. His cousins on the high road do it before they charge. Give them room.',
      '這孩子縮成球是想睡。高徑上那幾隻可不同，縮起來就要衝了，得讓出整條路。'],
    secret: ['West of the mill, take the north fork to Windloom Eyrie. Stay between the blue threads. Dodge when the gold one comes.',
      '從風磨往西，岔路向北就是織風巢庭。青絲張開時留在中間，等金梭出手再往旁邊躲。'],
    bond: ['My first letter made it through the eyrie this morning. It still smells of rain. Thank you.',
      '今早，第一封信終於穿過巢庭送到了。信紙還帶著雨味呢。多虧有你。'],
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
  const greeting = a.feeding ? v.feeding : a.activity === 'chat' ? v.chat : s.night ? v.night : v.day
  const resume = () => action(tr('Back to the spire', '回到天塔'), leave)
  const spool = returned ? v.home : found ? v.found : v.lost
  line(courier && found && !returned && !a.feeding ? spool : greeting, 'joy')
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
  choice('favor', courier ? tr('Is the mail route safe?', '驛路安全嗎？') : tr('Where does moon silk come from?', '月絲從哪裡來？'), () => {
    if (s.friends?.has('silkmoth') && s.victories?.has('gale')) {
      return satchelStory(a, s, { tr, line, choice, mark, paid, resume, back })
    }
    const helped = courier ? s.victories?.has('gale') : s.friends?.has('silkmoth')
    line(helped ? v.bond : v.secret, helped ? 'joy' : 'quiet')
    back()
    resume()
  })
  if (a.feeding) choice('look', tr('What does it do in the wild?', '牠在野外也這麼親人嗎？'), () => {
    line(v.wild)
    back()
    resume()
  })
  resume()
}

// A completed flight and the moth's repaired wing meet in a last errand.
// Neither the hint nor a cancelled conversation consumes the reward.
function satchelStory(a, s, { tr, line, choice, mark, paid, resume, back }) {
  const courier = a.id === 'kestrel'
  const next = () => {
    back()
    resume()
  }
  if (s.satchel === 'delivered') {
    line(courier
      ? ['Your silver seam held. Even the letters at the bottom stayed dry.', '銀線撐住了。連袋底的信都沒沾上一滴雨。']
      : ['A letter from the eyrie! I know that tiny silver knot.', '巢庭的來信！看，這小小的銀結我認得。'], 'joy')
  } else if (!courier && !s.satchel) {
    line(['Kestrel tore his mailbag in the eyrie. Could your moth lend me a thread?',
      '風隼的郵袋在巢庭扯破了。能請你的月綃蛾借我一縷絲嗎？'])
    choice('take', tr('Mend the bag together', '一起縫補郵袋'), () => {
      if (s.satchel) return
      s.satchel = 'stitched'
      const saved = paid(a)
      line(['One last knot. Take the bag to Kestrel at the east arch.',
        '最後打個結。把郵袋送給東拱門旁的風隼吧。'], 'joy')
      if (!saved) mark(tr('Session only', '僅本次有效'))
      next()
    })
  } else if (courier && s.satchel === 'stitched') {
    line(['Is that my mailbag? I’d know that crooked buckle anywhere!', '這是我的郵袋嗎？這歪歪的扣子我不會認錯！'])
    choice('deliver', tr('Return the mended bag', '交還補好的郵袋'), () => {
      if (s.satchel !== 'stitched') return
      const coins = s.progress.coins
      if (!Number.isSafeInteger(coins) || coins < 0 || coins > 999969) {
        line(['Make a little room in your purse first.', '先替錢袋騰點空間吧。'])
      } else {
        s.satchel = 'delivered'
        s.progress.coins += 30
        const saved = paid(a)
        line(['Just in time for the first flight. This one’s for Iri.', '趕上第一班了。這封信是寄給伊璃的。'], 'joy')
        mark(tr('+30 gold', '+30 金幣') + (saved ? '' : tr(' · Session only', ' · 僅本次有效')))
      }
      next()
    })
  } else line(courier
    ? ['Iri has my torn mailbag. Perhaps your moth could help her.', '破郵袋在伊璃手上，你的月綃蛾也許能幫上忙。']
    : ['The mailbag is ready. Kestrel has been waiting by the east arch.', '郵袋補好啦。風隼還在東拱門旁等你呢。'])
  next()
}
