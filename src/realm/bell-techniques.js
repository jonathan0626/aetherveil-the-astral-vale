import { perfectWard } from './timing.js'

// Both wands learn the same techniques. Read the live journal at cast time,
// since dialogue can award a lesson without recreating the combat instance.
export function learned(settings, gift) {
  const known = settings.chronicle?.gift
  return known === 'both' || known === gift
}

export const afterchime = { delay: 0.8, power: 18, tint: 0xffad49 }
export const hushveil = { radius: 10, refund: 2, tint: 0x64ffe5 }
export const techniqueName = {
  afterchime: ['Afterchime', '餘鐘震響'],
  hushveil: ['Hushveil', '靜夜結界'],
}

export function techniqueNote(settings, key, radius) {
  const zh = !!settings.zh
  if (key === 'pulse' && learned(settings, 'strike')) {
    const { delay, power } = afterchime
    return {
      name: techniqueName.afterchime[+zh],
      text: zh
        ? `${delay} 秒後在原地再次震擊，對 ${radius} 公尺內的敵人造成 ${power} 點基礎傷害。`
        : `After ${delay} s, the blast repeats where you cast it. Deals ${power} base damage within ${radius} m.`,
    }
  }
  if (key === 'ward' && learned(settings, 'ward')) {
    const { radius, refund } = hushveil
    return {
      name: techniqueName.hushveil[+zh],
      text: zh
        ? `開盾後 ${perfectWard} 秒內首度格擋，消散 ${radius} 公尺內飛行中的魔彈，護盾冷卻縮短 ${refund} 秒。`
        : `Block in the first ${perfectWard} s to clear flying shots within ${radius} m and cut shield cooldown by ${refund} s. Once per cast.`,
    }
  }
  return null
}
