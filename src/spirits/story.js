export const questions = [
  {
    prompt: [
      'A paper boat bumps your boot. Where do you point the bow?',
      '一艘紙船輕輕碰了碰你的靴尖。你把船頭轉向哪裡？',
    ],
    choices: [
      ['Under the moonlit bridge', '月光下的橋洞'],
      ['Toward the wisteria', '岸邊垂落的紫藤'],
      ['Into the last sunbeam', '湖面上最後一縷陽光'],
    ],
  },
  {
    prompt: [
      'The sail reads “One gift for passage.” What do you leave?',
      '帆上寫著「船資是一份禮物」。你往船裡放了什麼？',
    ],
    choices: [
      ['A silver bell', '一枚小銀鈴'],
      ['A fallen petal', '一片飄落的花瓣'],
      ['A sun-warmed pebble', '一顆曬得暖暖的小石子'],
    ],
  },
  {
    prompt: [
      'The sail stirs. How do you see the little boat off?',
      '小小的帆動了一下。你怎麼替紙船送行？',
    ],
    choices: [
      ['Whistle four notes', '用口哨吹出四個音'],
      ['Wade alongside it', '涉水陪它走一段'],
      ['Conjure a tailwind', '揮杖送一陣順風'],
    ],
  },
]

export const encounters = {
  lumen: {
    story: [
      'Lumen sneezes out a star and searches the boat for it. It’s right there on the tip of that snout.',
      '流光打了個噴嚏，噴出一顆小星星。牠在船上找了半天，星星就在牠的鼻尖上。',
    ],
    hint: [
      'Cast Resonance between the banners on Mirrorlake Bridge.',
      '在湖光長橋的兩面旗幟之間施放星鈴共鳴。',
    ],
  },
  fox: {
    story: [
      'Flora brushes the wisteria with one tail. By the time the boat slips past, it’s a floating garden.',
      '花梨用尾巴輕掃紫藤。等紙船鑽出花簾，船上已經開滿了花。',
    ],
    hint: [
      'Look for the last fallen petal in Wisteria Hollow.',
      '去紫藤聖林，找回最後一片落花。',
    ],
  },
  owl: {
    story: [
      'Rime whistles your four notes back. The last one freezes into a little bell of ice on the mast.',
      '凜羽照著你的口哨唱了四個音。最後一個音在桅杆上結成一只冰鈴。',
    ],
    hint: [
      'Listen for a four-note call at Frostfall and echo it back.',
      '在冰晶裂谷聽清楚四個音，再依序回應。',
    ],
  },
  ray: {
    story: [
      'Sol slips under the hull. For a heartbeat, the little boat casts a shadow on the clouds below.',
      '曦潮悄悄托起船底。有那麼一瞬間，你看見紙船的影子落在底下的雲海上。',
    ],
    hint: [
      'Bring a broom to Tidal Cloister and look for rings in the mist.',
      '帶著掃帚到潮汐修院，找找海霧裡的光環。',
    ],
  },
  hare: {
    story: [
      'Luna hops onto the boat’s reflection. The real boat rocks, just once.',
      '月白跳上了水裡的倒影。水面上的紙船也跟著搖了一下，就那麼一下。',
    ],
    hint: [
      'Take three chimes behind Moonveil Falls at night.',
      '帶上三枚星鈴，趁夜走進月瀑的水簾後方。',
    ],
  },
  ember: {
    story: [
      'Cinder shakes out a wing. A stray spark lands in the paper lantern you could swear was a boat.',
      '燼羽抖了抖翅膀，一點火星落進紙燈籠裡。奇怪，剛才明明還是艘船。',
    ],
    hint: [
      'Defeat the Emberfield boss, then search west of the Sun Dial by day.',
      '擊敗餘燼原野的首領後，白天到日晷之丘西側找找。',
    ],
  },
  hart: {
    story: [
      'Sylvan bends to drink. A fern uncurls from the mast and tickles the tip of a velvet nose.',
      '森曜低頭喝水。桅杆上冒出一片捲著的蕨葉，剛好在牠的鼻尖上舒展開來。',
    ],
    hint: [
      'Light all five seals, then head west along the ridge north of the Astral Court.',
      '點亮五枚星印後，沿著星鐘王庭正北方的山稜往西走。',
    ],
  },
  silkmoth: {
    story: [
      'A Moonsilk Moth alights on the torn sail. When it lifts off, a silver seam runs from mast to hem.',
      '月綃蛾停在破了一角的紙帆上。牠振翅飛起時，一道銀線已從桅杆縫到帆腳。',
    ],
    hint: [
      'Ring all three bells at Cloudloom Spire, then search southeast of the Silk Mill at night.',
      '敲響雲織天塔的三枚風鈴，夜裡去緋絹風磨東南方找找。',
    ],
  },
}

// Each shore has three gifts (bell, petal, pebble). Read across for whistle, wade, wind.
const crossings = [
  [
    ['owl', 'lumen', 'silkmoth'],
    ['owl', 'hare', 'silkmoth'],
    ['lumen', 'hare', 'ray'],
  ],
  [
    ['owl', 'hart', 'silkmoth'],
    ['fox', 'hart', 'fox'],
    ['hart', 'fox', 'ember'],
  ],
  [
    ['lumen', 'ray', 'ray'],
    ['ember', 'hare', 'ray'],
    ['ember', 'hart', 'ember'],
  ],
]

export function matchSpirit(answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length) return null
  for (const answer of answers) {
    if (!Number.isInteger(answer) || answer < 0 || answer >= 3) return null
  }
  const [shore, gift, farewell] = answers
  return crossings[shore][gift][farewell]
}

export function encounterPage(id, zh) {
  if (!Object.hasOwn(encounters, id)) throw new RangeError('Unknown spirit')
  return 'spirit-' + id + (zh ? '-zh' : '') + '.html'
}
