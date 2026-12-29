import { village } from './valley.js'
import { keepers, keeperFor } from './constellations.js'
import { fieldStage } from './habitat-data.js'
import { fieldNotes } from './field-notes.js'
import { finishedPress, pressNote, pressTarget } from './orchard-life.js'
import { chartStep } from './star-watch.js'
import { flowCount, sluices } from './prism-springs.js'
import { received } from './dawn-mail.js'

// A star is a real action in a location, not a visit or a new collectible.
// Read the existing systems so a returning traveller never has to repeat
// a one-shot interaction. A journey only needs to remember its final skies.
const seal = (s, id) => !!s.found?.has(id)
const duet = (s, id) => !!s.voices?.has(id)
const photo = (s, id) => !!s.photos?.has(id)
const spell = (s, id) => !!s.awakened?.has(id)
const signal = (s, id) => !!s.signals?.has(id)
const survey = (s, id) => fieldStage(s, id) === 4
const entry = (check, title, hint) => ({ check, title, hint })
export const landmarks = {
  home: entry(s => !!s.chimes?.has('bridge'), ['Between two banners', '雙旗間的星鈴'],
    ['Step between the bridge banners. Cast Resonance on the exploration row and collect the blue light.',
     '站到橋上兩面旗幟之間，在探索頁施放星鈴共鳴，走向藍光拾起星鈴。']),
  observatory: entry(seal, ['A shadow at noon', '日影刻度'],
    ['Touch the seal beside the dial. Follow its long shadow west to a bend with a hidden chime.',
     '在日晷旁點亮星印。再順著石晷朝西走，彎道上還有一枚隱藏星鈴。']),
  village: entry(s => !!s.chimes?.has('lantern'), ['The lantern’s voice', '北街燈語'],
    ['Use Resonance under the lamps north of the square. Collect the light, then visit Rowan at the inn.',
     '走到市集廣場北邊的街燈下，施放星鈴共鳴並拾取藍光。旅店的梟爺也在找這枚鈴。']),
  harps: entry(duet, ['Wind in the strings', '弦上的風'],
    ['Land by the giant harp. Use Resonance to tune the strings. The other voice waits at Vesper Arch.',
     '落在巨琴旁，在探索頁使用星鈴共鳴為琴弦調音。另一道和聲來自暮星月門。']),
  grove: entry(seal, ['Beneath the wisteria', '紫藤花下'],
    ['Light the seal under the boughs. Look for a violet fox and ask about her missing blossom.',
     '點亮花架下的星印。留意樹下的紫藤花狐，問問牠遺失的落花。']),
  falls: entry(s => !!(s.mintBed?.leaf || s.mintBed?.flower), ['Moon mint', '水簾藥草'],
    ['Pick sunleaf in daylight or a night bloom after dark on the left bank. Fennel brews both in Lamplight.',
     '在瀑布左岸採向陽葉或月夜花，任一種即可。暮燈市集的茴香會幫忙調製藥水。']),
  vesper: entry(duet, ['The arch answers', '月門回聲'],
    ['Land between the amethyst pillars. Cast Resonance on the exploration row and listen for the answering note.',
     '在紫晶石柱間落地，切到探索頁施放星鈴共鳴。留神聽月門從遠方送回的和聲。']),
  basin: entry(spell, ['Cross the silver spray', '穿越銀霧'],
    ['Stand by the basin and face clear ground. Use Starstep on the exploration row to dash through the mist.',
     '站在水庭中央，轉向空曠的石道，在探索頁使出星隙瞬移。要確實移動才會喚醒水庭。']),
  spire: entry(seal, ['Court of the clock', '星鐘庭院'],
    ['Step outside the south doors and light the courtyard seal. Lyra has a second mystery inside the hall.',
     '穿過城堡南門，在前庭點亮星印。回到大殿還能向黎菈打聽失落的一刻。']),
  spirefall: entry(survey, ['One ear to the sky', '聽風的長耳朵'],
    ['Meet Niva on the ice. Leave clover in the west bed and watch for a hare, then report back.',
     '找雪芮接下委託。把苜蓿放到西側草床，退回星印看霜穗兔進食，再回報雪芮。']),
  rookery: entry(photo, ['A golden wing', '金翎留影'],
    ['Open Photo mode on the roost. Frame the phoenix until its name appears, then save a PNG.',
     '在峰頂開啟拍照模式。等金冠鳳凰進入畫面中央、名稱浮現後，儲存 PNG。']),
  library: entry(spell, ['A page of light', '照亮書頁'],
    ['At the heart of the library, cast Resonance on the exploration row to wake the star map.',
     '走進書殿中央，在探索頁施放星鈴共鳴，喚醒書頁間的星圖。']),
  carillon: entry(signal, ['The thirteenth stroke', '第十三聲'],
    ['Ring the bell beneath the abbey arch. Its echo survives even if you have not yet spoken to Lyra.',
     '到修院拱頂的鐘下敲鐘。即使還沒聽過黎菈的故事，鐘聲也會留在這趟旅程裡。']),
  rift: entry(seal, ['Songs in the ice', '冰紋鳥歌'],
    ['Light the seal among the crystals. Stay for the snow owl’s four-note call and try answering it.',
     '在冰晶間點亮星印。附近的雪鴞會唱一段四音旋律，試著跟牠合唱。']),
  canopy: entry(survey, ['A parcel of gold', '一喙金粉'],
    ['Find Sorrel or Pavo. Open the western orchid and watch the jewelwing carry pollen east. Return to either keeper.',
     '找栗芽或靛羽接委託。撥開西側蘭花，退回星印看蜂鳥向東傳粉，再回報任一人。']),
  glasshouse: entry(photo, ['Wings under glass', '溫室蝶影'],
    ['Use Photo mode under the glass dome. Centre the butterfly and save a PNG when its name appears.',
     '在花房玻璃穹頂下開啟拍照模式。將鳳蝶置中，等名稱出現後儲存 PNG。']),
  skyport: entry(signal, ['Mooring lights', '引航燈'],
    ['Use the mooring dial on the central platform. At dusk, look east for wolves pursuing the rams.',
     '在平台中央啟動繫船燈。黃昏後往東看，狼群會開始追逐岩羊。']),
  mill: entry(spell, ['A turning sail', '風車甦醒'],
    ['Land by the mill and cast Wildbloom on the exploration row. Watch the sails catch the wind.',
     '在磨坊中央落地，切到探索頁施放繁花之息。抬頭看看重新迎風的葉片。']),
  sunfall: entry(signal, ['Draw the sun', '日輪汲光'],
    ['Use the compass beside the pool. Follow the sunlight from the rising wheel down the waterfall.',
     '走到池畔的羅盤，喚醒日輪。觀察金光如何沿著瀑布流回水池。']),
  sunpost: entry(received, ['A letter from home', '晨翼家書'],
    ['Accept Pip’s letter in Lamplight from 06:00 to 22:00. Post it in the winged box at Dawnwing.',
     '06:00 至 22:00 在暮燈市集向皮普接下家書。帶到晨翼驛站，投入翼形信箱。']),
  orchard: entry(finishedPress, ['First press', '初榨之約'],
    ['Pick apples in the east, press them and feed the twins to the west. Find Bram to finish the delivery.',
     '在東邊摘果、回水車屋榨汁，再往西餵岩羊。找伯朗決定把果汁送給誰。']),
  abbey: entry(seal, ['Above the tide', '潮上星印'],
    ['Light the waterside seal. The dawn ray nearby will show you a flight through two rings.',
     '點亮水畔星印。附近的曦光星魟會邀你騎掃帚穿越兩道光環。']),
  tidebell: entry(signal, ['A bell over water', '水上潮音'],
    ['Ring the bell at the middle of the court. Its voice joins the beacons of Zephyr and the Moonroot tree.',
     '在鐘庭中央敲響潮音鐘。它會與風帆空港的繫船燈及月華古樹一起回應天際巡禮。']),
  lotusmere: entry(signal, ['Lanterns on the current', '隨水放燈'],
    ['Stand on the golden lotus on the boardwalk. Release the lanterns and look north along the channel.',
     '站上木棧道的金蓮放飛祈願燈。面向北方，燈火會順著水道升起。']),
  kiln: entry(survey, ['Room for two', '兩處暖石'],
    ['Ask Flint about the vent. Clear the eastern crust, wait for the newts to separate, then report back.',
     '向烏炭打聽火口。打開東側硬殼，退回星印等兩隻蠑螈各據一方，再回報烏炭。']),
  mistfen: entry(s => s.fen === 'kept', ['Three calls in the mist', '霧裡三聲'],
    ['Answer the three calls with the whistle at the hide. Visit Reed on the bank from 05:00 to 22:00.',
     '在亭裡吹蘆哨，依序回應兩岸的三聲鹿鳴。05:00 至 22:00 找鶴羽回報。']),
  starbay: entry(signal, ['Two verses for a whale', '遠灣鯨歌'],
    ['At the bay’s instrument, echo both phrases to draw in the whale. Return to compose your own call.',
     '到灣邊的樂器旁，依序回應兩段旋律，喚來星鯨。之後可以回來自編鯨歌。']),
  moonroot: entry(signal, ['Roots that remember', '樹根裡的星火'],
    ['Wake the old tree at its roots. At dawn, look to the eastern meadow for stags taking turns on watch.',
     '走近樹根，喚醒月華古樹。天亮後到東邊的草地看看，荊角鹿會輪流放哨。']),
  frostveil: entry(signal, ['Two wings of winter', '冰窗雙翼'],
    ['Step on both wing inlays in the cloister. Use the central moth seal once both wings are lit.',
     '沿著彩窗走廊踏亮兩枚翼印，順序不限。再走到中央蝶印，喚醒極光霜蝶。']),
  moonsail: entry(s => s.chart === 'kept', ['A sky to follow', '星海歸途'],
    ['Meet Luma at night. Light both prisms, align the astrolabe and guide the little ray home.',
     '夜裡向露瑪接委託。點亮兩側稜鏡、校準中央星盤，再幫幼魟找到回家的路。']),
  aqueduct: entry(s => s.sluices === 7, ['Three springs', '三泉合流'],
    ['Open the amber, sky and jade wheels in any order. Watch the swifts when the water wheel reaches full speed.',
     '轉動琥珀、天青、翡翠三座手輪，順序不限。水車全速運轉後，留意重返水廊的雨燕。']),
}

export function lit(s, site) {
  return !!keeperFor(site) && landmarks[site.id].check(s, site.id)
}
export function nextStar(s, keeper) {
  return keeper.stops.find(site => !lit(s, site))
}
export function stepSite(s, site) {
  if (site.id === 'sunpost' && !s.mail) return village
  if (site.id === 'orchard') return pressTarget(s)
  return site
}

export function stepHint(s, site) {
  const i = +s.zh
  const {id} = site
  if (!lit(s, site)) {
    if (site.species) {
      const stage = fieldStage(s, id)
      if (stage) return fieldNotes[id].steps[stage - 1][i]
    }
    if (id === 'moonsail') return chartStep(s)
    if (id === 'orchard') return pressNote(s)
    if (id === 'sunpost' && s.mail) return s.zh ? '帶著家書到驛站的翼形信箱。兩枚郵章都可省略。' : 'Post the letter at Dawnwing. Both extra stamps are optional.'
    if (id === 'mistfen' && s.fen) return s.zh ? '回到岸邊找鶴羽 · 05:00–22:00' : 'Find Reed on the bank · 05:00–22:00'
    if (id === 'frostveil' && s.wings) {
      if (s.wings === 3) return s.zh ? '雙翼已亮。走到中央蝶印，喚醒極光霜蝶。' : 'Both wings are lit. Awaken the moth at the central seal.'
      return s.zh ? '還有一枚翼印，在彩窗間的石道上。' : 'One wing remains on the aisle between the stained glass.'
    }
    if (id === 'aqueduct' && s.sluices) {
      const wheel = sluices.find(v => !(v.bit & s.sluices))
      return flowCount(s.sluices) + '/3 · ' + (s.zh ? '尚未開啟的水閘有' + wheel.zh + '。' : 'Still closed · ' + wheel.en)
    }
  }
  return landmarks[id].hint[i]
}

export function readSkies(s, ids) {
  if (!Array.isArray(ids)) return
  for (const k of keepers)
    if (ids.includes(k.id) && s.met?.includes(k.id) && !nextStar(s, k))
      (s.skies ??= new Set()).add(k.id)
}
export const reward = k => k.stops.length * 4
export function joinStars(s, k) {
  if (!keepers.includes(k) || s.skies?.has(k.id) || !s.met?.includes(k.id) || nextStar(s, k)) return false
  const coins = s.progress?.coins
  if (!Number.isSafeInteger(coins) || coins < 0 || coins > 999999 - reward(k)) return false
  s.progress.coins += reward(k)
  s.skies ??= new Set()
  s.skies.add(k.id)
  return true
}
