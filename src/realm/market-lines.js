import { bonuses, tonicRecovery } from './treasure.js'
import { price } from './progression.js'
import { echoes } from './journey.js'

export const voices = {
  fox: {
    name: ['Fennel', '茴香'],
    role: ['Herbalist', '藥草師'],
    harvest: [
      'I know that scent! Put the moon mint on the cloth. I’ll fetch my copper pot.',
      '這股清香……是月瀑的薄荷！先擱在那塊布上，我去拿小銅壺。',
    ],
    day: [
      'Mind the drying rack. One sneeze and we’ll both smell of mint till supper.',
      '晾草架旁可別打噴嚏，咱倆會一路香到晚飯時。',
    ],
    night: [
      'See the pink in that bottle? I caught the last light of dusk.',
      '瓶裡那抹粉紅，看見了嗎？是我收的最後一縷晚霞。',
    ],
    question: ['What should I pack?', '出門該帶些什麼？'],
    answer({ stock }) {
      if (stock.tonic && stock.dew)
        return [
          `Save the dew for a bad scrape. In combat, either drink makes you wait ${tonicRecovery} seconds for the next.`,
          `月露留著救急。交手時，生命藥水跟月露不管先喝哪一瓶，都得隔 ${tonicRecovery} 秒再喝。`,
        ]
      if (stock.dew)
        return [
          'Your moon dew heals every wound. Take a little tonic for the small cuts.',
          '你帶的月露能回滿生命。再捎瓶生命藥水吧，小擦傷用它就夠了。',
        ]
      if (stock.tonic)
        return [
          `Your tonic restores ${bonuses.tonic} HP. For a longer trip, tuck some moon dew in your bag.`,
          `你那瓶藥水能回復 ${bonuses.tonic} 點生命。要走遠路的話，再帶一滴月露吧。`,
        ]
      return [
        `No medicine? Start with a healing tonic. One sip restores ${bonuses.tonic} HP.`,
        `背包裡沒帶藥呀？先備瓶生命藥水，一口就能回復 ${bonuses.tonic} 點生命。`,
      ]
    },
    request: [
      'Is the moon mint still in bloom? Land at Moonveil Falls and tell me. By the stepping stones, I gather leaves by day and flowers at night.',
      '西北邊的月薄荷還開著嗎？去月瀑洞窟落地瞧瞧，回來告訴我吧。石徑旁那一叢，白天採葉，夜裡摘花。',
    ],
    proof: ['Land at Moonveil Falls', '在月瀑洞窟落地'],
    thanks: [
      'I can smell the blossoms on your coat! Pick something for the road.',
      '你袖口還沾著花香呢！來，挑份補給帶著走。',
    ],
    after: [
      'I’ve put the kettle on. The first cup of moon mint is yours.',
      '水煮上了。第一杯月薄荷茶，留給你。',
    ],
  },
  hare: {
    name: ['Mica', '雲母'],
    role: ['Lapidary', '寶石匠'],
    day: [
      'Hold still a moment. I’m lining up a sunbeam with this stone.',
      '站著別動，借我一束從你肩頭透過來的光。',
    ],
    night: [
      'I cut by daylight and polish by lamplight. Every scratch casts a little shadow.',
      '白天切，夜裡磨。燈一斜，連最細的刮痕都有影子。',
    ],
    question: ['Can you check my wand?', '能幫我看看魔杖嗎？'],
    answer({ progress }) {
      const rank = progress.ranks.wand
      const cost = price(rank)
      if (!cost)
        return [
          `Already +${rank}. A finer cut would split the stone. Your wand is at its best.`,
          `已經 +${rank} 了。再磨一刀，石頭就裂啦。這把杖已經滿級了。`,
        ]
      const ready = progress.shard >= cost.shard && progress.core >= cost.core
      const shards = `${progress.shard}/${cost.shard}`
      const cores = `${progress.core}/${cost.core}`
      return [
        `For +${rank + 1}, I count ${shards} shards${cost.core ? ` and ${cores} cores` : ''}. ` +
          (ready ? 'All set for the forge!' : 'Try hunting guardians for the rest.'),
        `魔杖升到 +${rank + 1}，你有星砂 ${shards}${cost.core ? `、晶核 ${cores}` : ''}。` +
          (ready ? '材料齊了，去強化工坊吧！' : '缺的材料，找守衛碰碰運氣吧。'),
      ]
    },
    request: [
      'I want to see how a cut holds up. Upgrade any piece of gear at the forge and show me.',
      '想看看我的切工耐不耐用。到強化工坊升級任一件裝備，再拿來給我瞧瞧。',
    ],
    proof: ['Upgrade any gear at the forge', '在強化工坊升級任一件裝備'],
    thanks: [
      'A clean edge all the way round. Lovely work! Which would you like?',
      '整圈稜線都這麼俐落，漂亮！這兩樣你喜歡哪一樣？',
    ],
    after: [
      'I’ve kept a sketch of your setting for my apprentice.',
      '我把你那件裝備的鑲法畫下來了，正好拿來教徒弟。',
    ],
  },
  owl: {
    name: ['Rowan', '梟爺'],
    role: ['Innkeeper', '旅店主人'],
    day: [
      'The floorboards know your step. Come in, the sunny seat is free.',
      '光聽地板響，我就認得你的腳步。進來吧，靠窗的暖位子還空著。',
    ],
    night: [
      'I keep one lantern lit for the last traveller. Tonight that might be you.',
      '我總給最後一位旅人留盞燈。今晚，說不定就是你了。',
    ],
    question: ['What do you hear in the wind?', '風裡有什麼聲音？'],
    answer({ chimes }) {
      const count = chimes.size
      if (count === echoes.length)
        return [
          'All six chimes, singing in tune. Try Starstep twice and feel how quickly it returns.',
          '六枚星鈴，聲聲都合了拍。連著使兩次星隙瞬移，試試有多快。',
        ]
      if (!count)
        return [
          'Six bells are hiding. Cast Resonance on High Street, north of the square. Follow the blue light.',
          '六枚星鈴都藏起來了。先去廣場北邊的街上施放星鈴共鳴，再循著藍光走。',
        ]
      return [
        `I hear ${count} of ${echoes.length}. Cast Resonance near a blue spark. You have 25 seconds to reach the chime.`,
        `六枚星鈴裡，我聽見了 ${count} 枚。在藍色星火旁施放星鈴共鳴，趁星鈴現形的 25 秒內靠近它。`,
      ]
    },
    request: [
      'The lamp on High Street has gone quiet. Cast Resonance there and touch the blue chime for me.',
      '市集北街那盞燈不響了。替我到那兒施放星鈴共鳴，靠近藍光，拾起星鈴吧。',
    ],
    proof: ['Collect the High Street chime', '拾起市集北街的星鈴'],
    thanks: [
      'Hear that? The lamp is singing again. Choose a keepsake, friend.',
      '聽，街燈又唱起來了。老朋友，挑一樣留作紀念吧。',
    ],
    after: [
      'The little bell wakes me before the baker does. I’d missed that sound.',
      '現在每天叫醒我的，是那枚小鈴，比麵包師還早。真懷念這聲音。',
    ],
  },
}
