import { sunpost } from './valley.js'

export const postage = { juniper: 'petal', wick: 'flame' }
export const received = (s) => s.mail?.phase === 'sent'
export function readMail(s, raw) {
  if (!s.met?.includes('pip') || !['carrying', 'sent'].includes(raw?.phase)) return
  if (raw.phase === 'sent' && !s.places.has(sunpost.id)) return
  s.mail = { phase: raw.phase }
  for (const [id, token] of Object.entries(postage))
    if (s.met.includes(id) && raw[token] === true) s.mail[token] = true
}
export function acceptLetter(s) {
  if (s.mail || !s.met?.includes('pip')) return false
  s.mail = { phase: 'carrying' }
  return true
}
export function addSeal(s, id) {
  if (!Object.hasOwn(postage, id) || !s.met?.includes(id) || s.mail?.phase !== 'carrying')
    return false
  const token = postage[id]
  if (s.mail[token]) return false
  s.mail[token] = true
  return true
}
export function pay(s) {
  return 24 + (s.mail?.petal ? 8 : 0) + (s.mail?.flame ? 8 : 0)
}
export function byPost(s, p, range = 2.9) {
  return !!(
    s.places.has(sunpost.id) &&
    !p.court &&
    p.onGround &&
    !p.landing &&
    !p.flying &&
    Math.abs(p.y - sunpost.y) < 1.4 &&
    (p.x - sunpost.x) ** 2 + (p.z - sunpost.z) ** 2 <= range * range
  )
}
export function postLetter(s, p) {
  if (!byPost(s, p) || s.mail?.phase !== 'carrying') return
  const coins = s.progress.coins,
    reward = pay(s)
  if (!Number.isSafeInteger(coins) || coins < 0 || coins > 999999 - reward) return 0
  s.progress.coins += reward
  s.mail.phase = 'sent'
  return reward
}
export function postPrompt(s) {
  if (!s.mail) return s.zh ? '查看驛站告示' : 'Read the post notice'
  if (received(s)) return s.zh ? '讀一封回信' : 'Read the reply'
  return s.zh ? '投遞家書' : 'Post the letter'
}
export function postText(s) {
  if (!received(s))
    return s.zh
      ? '暮燈市集的皮普正在找人送信。清晨六點到晚上十點，沿街就能找到他。'
      : 'Pip needs a courier. Look for the red panda in Lamplight between 06:00 and 22:00.'
  const { petal, flame } = s.mail
  if (petal && flame)
    return s.zh
      ? '「燈光映出花瓣的脈絡，像極了我們家窗外那棵樹。謝謝你把家帶到山上。」'
      : '“By lamplight the veins in that petal look like the tree outside our window. You brought home up the mountain.”'
  if (petal)
    return s.zh
      ? '「拆信時落下一片花瓣。山上還是冬天，家裡的春天卻先到了。」'
      : '“A petal fell out. Winter is still here, but spring has come in the mail.”'
  if (flame)
    return s.zh
      ? '「信封上的光，正好夠我在雪裡讀完最後一行。」'
      : '“That little flame was enough to read the last line in the snow.”'
  return s.zh
    ? '「紙上有一道摺痕。弟弟寫字時總愛把手肘擱在信上，他一點也沒變。」'
    : '“I recognise the crease where my brother leans his elbow on the paper. He hasn’t changed.”'
}
