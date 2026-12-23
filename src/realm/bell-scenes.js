import { nextThread, threadStep } from './chronicle.js'
import { techniqueName } from './bell-techniques.js'

export const title = ['The Missing Hour', '失落的一刻']
const stops = {
  guide: ['Meet Lyra in the central aisle', '在中央走道找黎菈'],
  healer: ['Speak to Iris in the west wing', '到西翼找伊芮絲'],
  archivist: ['Speak to Alden in the east wing', '到東翼找奧登'],
  carillon: ['Ring the bell at Hushbell Abbey', '敲響北境靜鈴修院的鐘'],
}
export function objective(s) {
  const id = nextThread(s)
  return id ? stops[id][+s.zh] : title[+s.zh]
}
export function invitation(s, id) {
  const c = s.chronicle
  const tr = (en, zh) => (s.zh ? zh : en)
  if (id === 'guide') {
    if (!c) return tr('Who are you waiting for?', '妳在等誰？')
    if (c.ending) return tr('Did he make it home?', '他平安回來了嗎？')
    if (threadStep(s) === 3)
      return c.answered ? tr('Send a reply', '回應哥哥的呼喚') : tr('Open the locket', '打開懷錶')
    return tr('About your brother…', '關於妳哥哥……')
  }
  if (c?.ending && id === nextThread(s)) return tr('Teach me your magic', '教我你的法術')
  if (c?.ending) return tr('That night in the pass…', '那晚的山口……')
  if (!c) return tr('Why is Lyra still awake?', '黎菈怎麼還沒睡？')
  return id === 'healer'
    ? tr('What did the spring hear?', '泉水聽見了什麼？')
    : tr('May I see the ledger?', '能借我看守鐘簿嗎？')
}

const topics = {
  brother: /哥哥|兄長|岑恩|誰|在等|brother|cael|waiting|who/i,
  locket: /懷錶|時鐘|鐘聲|故事|祕密|秘密|locket|secret|bell|clock|hour/i,
  archivist: /手記|檔案|東翼|奧登|典藏|守鐘簿|alden|archive|ledger|east/i,
  healer: /泉|水|藥|伊芮絲|西翼|spring|water|iris|west/i,
  listen:
    /密語|暗號|泉|雨|星|石|聲|日記|聽|樂譜|守鐘簿|簿|線索|哥哥|岑恩|懷錶|敲|密碼|鐘|clue|locket|code|bell|brother|cael|song|listen|heard|melody|note|ledger|spring|rain|stone|star/i,
  memory: /為什麼|以前|小時候|故事|夜晚|懷錶|山口|風雪|why|story|memory|snow|pass|before|locket/i,
  puzzle: /懷錶|演奏|敲|暗號|鐘聲|音符|play|notes|code|locket|bell/i,
  lesson: /學|教|法術|魔法|力量|技能|teach|learn|magic|spell/i,
}
// Free text selects authored subjects, never an irreversible choice. No
// player text is inserted into markup, sent off-device or written to a save.
const suggestions = {
  brother: ['brother', '哥哥'],
  locket: ['locket', '懷錶'],
  archivist: ['Alden', '奧登'],
  healer: ['Iris', '伊芮絲'],
  listen: ['clue', '線索'],
  memory: ['memory', '以前'],
  puzzle: ['notes', '音符'],
  lesson: ['magic', '魔法'],
}
export function topicPrompt(s, rows) {
  const words = rows.filter((r) => Object.hasOwn(topics, r.id)).map((r) => suggestions[r.id][+s.zh])
  if (!words.length) return ''
  return s.zh ? '試著問「' + words.join('」或「') + '」' : 'Ask about ' + words.join(' or ') + '…'
}
export function askTopic(rows, input) {
  const query = String(input).trim().normalize('NFKC')
  if (!query) return
  return rows.find(({ id }) => Object.hasOwn(topics, id) && topics[id].test(query))?.id
}
export const names = { stone: ['Stone', '岩石'], rain: ['Rain', '雨滴'], star: ['Star', '星辰'] }
export function technique(s, kind) {
  return techniqueName[kind === 'strike' ? 'afterchime' : 'hushveil'][+s.zh]
}

export function chapter(s, id, page = '') {
  const c = s.chronicle,
    dest = nextThread(s)
  const lyra = id === 'guide',
    iris = id === 'healer'
  const tr = (en, zh) => (s.zh ? zh : en)
  const reply = (id, en, zh, detail) => ({ id, label: tr(en, zh), detail })
  const scene = (line, ...rows) => ({ line, rows })
  const lead = () => reply('lead', objective(s), objective(s))
  const back = reply('start', 'Back to the story', '接著說吧')
  const close = reply('leave', 'Until next time.', '我們下次見。')
  const memory = reply(
    'memory',
    iris ? 'How can water remember?' : 'Were you there that night?',
    iris ? '泉水也會有記憶嗎？' : '那晚你也在場嗎？',
  )
  const entry = (key) =>
    reply(
      key,
      key === 'archivist' ? 'I’ll ask Alden first.' : 'I’ll ask Iris first.',
      key === 'archivist' ? '我先去東翼找奧登。' : '我先去西翼問伊芮絲。',
    )
  const learn = (skill) =>
    reply('study', 'Show me ' + technique(s, skill), '我想學' + technique(s, skill))
  const skill = iris ? 'ward' : 'strike'
  if (page === 'memory')
    return scene(
      iris
        ? tr(
            'When Cael was small, he hid a laugh in this spring. On very cold mornings I can still hear it under the ice.',
            '岑恩小時候在泉邊笑掉了一顆乳牙。每到最冷的早晨，我還能聽見冰層下的咯咯笑聲。',
          )
        : tr(
            'I was on watch. Cael tucked a spare pair of tiny mittens in his coat. He always counted the children twice.',
            '那晚我值班。岑恩往大衣裡多塞了一雙小手套。他出門前，總要把孩子的人數點兩遍。',
          ),
      back,
    )
  if (!c) {
    if (!lyra)
      return scene(
        iris
          ? tr(
              'Lyra has been winding her watch since midnight. Go gently. She’s waiting for a sound only her brother knows.',
              '黎菈從半夜就不停地替懷錶上發條。去陪陪她吧，她在等一個只有哥哥才懂的聲音。',
            )
          : tr(
              'A blank line in the ledger, right after midnight. Lyra knows whose name belongs there. Will you ask her?',
              '守鐘簿上，午夜那一欄空著。黎菈知道那裡本該簽上誰的名字。你去問問她好嗎？',
            ),
        lead(),
        memory,
      )
    if (page === 'brother' || page === 'locket')
      return scene(
        page === 'brother'
          ? tr(
              'My brother Cael keeps the bell at Hushbell Abbey. The pass is snowed in. Alden has his ledger. Iris can hear the pass through her spring.',
              '我哥哥岑恩在北境的靜鈴修院守鐘。大雪封了山口。奧登收著他的手記，伊芮絲能從泉水聽見山上的聲音。',
            )
          : tr(
              'My brother left me this little watch. Three notes will open it. Alden has the first two in his ledger. Ask Iris for the last.',
              '我哥哥岑恩守著北境的靜鈴修院。他留下的這只懷錶，要用三個音才能打開。前兩個記在奧登的守鐘簿裡，最後一個要問伊芮絲。',
            ),
        entry('archivist'),
        entry('healer'),
      )
    return scene(
      tr(
        'Every midnight my brother rings the bell one extra time. Just for me. Last night I waited until the candles went out.',
        '每晚敲完十二下，哥哥總會為我多敲一聲。昨晚，我等到蠟燭都燒完了。',
      ),
      reply('brother', 'Who gives you the last chime?', '最後那一聲，是誰敲的？'),
      reply('locket', 'May I see your locket?', '能讓我看看妳的懷錶嗎？'),
    )
  }
  if (c.ending) {
    const strike = c.ending === 'strike'
    if (page === 'studied')
      return scene(
        iris
          ? tr(
              'You caught the wind just in time. Now the next storm will break around you.',
              '你正好接住了那陣風。下次風雪來時，它就會從你身邊繞過。',
            )
          : tr(
              'That second note was yours. Take it beyond the gates.',
              '你聽，第二聲是你自己敲出來的。把它帶出城門吧。',
            ),
        close,
      )
    if (lyra)
      return scene(
        strike
          ? tr(
              'Your echo lit every brass marker along the pass. Cael followed it home with six children. Tonight I’ll ring the thirteenth chime for him.',
              '你的回聲點亮了山道上的每一枚銅路標。哥哥帶著六個孩子回來了。今晚，換我為他敲第十三聲。',
            )
          : tr(
              'Your veil held back the snow. They walked home under it, Cael and six children. One brought me a snowflake that won’t melt.',
              '你的結界擋住了風雪。哥哥牽著六個孩子平安回家了。有個孩子還送了我一片不會融化的雪花。',
            ),
        dest ? lead() : close,
      )
    if (id === dest) {
      if (page === 'lesson')
        return scene(
          iris
            ? tr(
                'The instant a shot touches your shield, turn its force outwards. The air will go still.',
                '在魔彈碰上護盾的那一瞬間，讓力量向外散開。你會聽見四周突然安靜下來。',
              )
            : tr(
                'Listen past the first blast. A second wave can strike the same place after you’ve moved away.',
                '第一下震波過後，留下那道回聲。即使你已經離開，它還能在原地再響一次。',
              ),
          learn(skill),
        )
      return scene(
        iris
          ? tr(
              'A child came home wearing one mitten. I know a spell that would have kept both hands warm. Want to try it?',
              '有個孩子回來時只剩一隻手套。我有辦法讓他的兩隻手都暖起來。想學嗎？',
            )
          : tr(
              'The last line of the ledger is full again. There’s room in the margin for one more spell.',
              '守鐘簿最後一欄又寫滿了。你看，頁邊還留著一行小字，是一個法術。',
            ),
        reply('lesson', 'Teach me your magic.', '請教我這個法術。'),
        memory,
      )
    }
    return scene(
      iris
        ? tr('The spring is full of laughter this morning.', '今早的泉水，滿是孩子們的笑聲。')
        : tr(
            'Six names in the register. All six signed in their own hands.',
            '名冊上多了六個名字。每一個，都是孩子們親手寫的。',
          ),
      memory,
      dest ? lead() : close,
    )
  }
  if (!lyra) {
    if (!c[id])
      return scene(
        iris
          ? tr(
              'Hold your hand over the water. Would you like to hear what Cael sent down the mountain?',
              '把手放在泉水上。你想知道岑恩從山上傳來了什麼嗎？',
            )
          : tr(
              'Here is Cael’s last page. Two small drawings sit where his signature should be.',
              '這是岑恩寫的最後一頁。原本該簽名的地方，畫了兩個小圖案。',
            ),
        reply(
          'listen',
          iris ? 'Let me hear the spring.' : 'What do the drawings mean?',
          iris ? '讓我聽聽泉水的聲音。' : '這是懷錶的暗號嗎？',
        ),
        memory,
      )
    return scene(
      iris
        ? tr(
            'Rain. One drop, right at the end. Cael always finishes his call the way a storm ends, with a single drop.',
            '是雨滴。每次暗號的最後，岑恩都會用一滴雨收尾。就像暴風雨過後，屋簷落下的最後一滴水。',
          )
        : tr(
            'A stone and a star. First the low note of stone, then the highest note, the star. The margin is still wet.',
            '一顆岩石，一顆星。先敲最低的岩石，再敲最高的星辰。你摸，頁角還是濕的。',
          ),
      lead(),
      memory,
    )
  }
  if (c.answered)
    return scene(
      tr(
        'That’s Cael! “Six children with me. The pass is gone.” We can light the way with an echo, or hold back the storm. Which shall we send?',
        '是哥哥！「我身邊有六個孩子，山路看不見了。」我們能用回聲點亮路標，也能替他們擋住風雪。你想怎麼回應？',
      ),
      reply('strike', 'Light the way.', '用回聲點亮山路。', technique(s, 'strike')),
      reply('ward', 'Shelter them.', '替他們擋住風雪。', technique(s, 'ward')),
    )
  if (dest === 'guide')
    return scene(
      tr(
        'The bell has woken my locket. Can you play the three notes that Alden and Iris gave you?',
        '懷錶隨著修院的鐘響動了起來。能替我敲出奧登和伊芮絲告訴你的三個音嗎？',
      ),
      reply('puzzle', 'Play the locket', '敲響懷錶'),
    )
  if (dest === 'carillon')
    return scene(
      tr(
        'Now we have the notes. Ring the bell at Hushbell Abbey, north of the library. Bring its echo back to me.',
        '暗號集齊了。去星落書殿北方的靜鈴修院敲響大鐘，再把回聲帶回來找我。',
      ),
      lead(),
    )
  return scene(
    dest === 'archivist'
      ? tr(
          'Alden keeps the ledger in the east wing. Look for the drawings on Cael’s last page.',
          '去東翼找奧登，看看哥哥在守鐘簿最後一頁畫了什麼。',
        )
      : tr(
          'Iris tends the spring in the west wing. Listen for the last drop.',
          '伊芮絲就在西翼的泉水旁。仔細聽聽最後那滴水。',
        ),
    lead(),
  )
}
