import { achievements, canClaimAchievement, claimAchievement, rewardText } from './achievements.js'
import { get, icon, selectRow } from './folio-art.js'

const groups = ['exploration', 'battle', 'bonds']
export function honors(settings, actions) {
  const root = get('awards')
  let current = 0
  const tr = (en, zh) => (settings.zh ? zh : en)
  function open() {
    root.innerHTML =
      '<header class="folioTools"><div id="honorIndex" class="folioSelector"></div><strong class="folioCount" id="honorCount"></strong></header>' +
      '<div id="honorList"></div><div id="honorStatus" role="status"></div>'
    const rows = achievements(settings)
    const first = rows.find((row) => row.ready)
    if (first) current = groups.indexOf(first.category)
    selectRow(
      get('honorIndex'),
      [tr('Exploration', '探索'), tr('Combat', '戰鬥'), tr('Bonds', '星伴')],
      current,
      (index) => {
        current = index
        showList()
        get('honorList').scrollTop = 0
      },
    )
    showList()
  }
  function showList() {
    const rows = achievements(settings)
    const done = rows.filter((row) => row.claimed || row.value === row.goal).length
    get('honorCount').textContent = tr('Earned ', '達成 ') + done + ' / ' + rows.length
    const pending = rows.filter((row) => row.ready).length
    get('honorStatus').textContent =
      settings.claimed.size === rows.length
        ? tr('All rewards collected · Keeper of the Vale', '全成就稱號 · 星穹典藏家')
        : pending
          ? tr('Rewards to collect', '待領獎勵') + '  ' + pending
          : tr('Claim each reward once per journey.', '每段旅程可各領取一次。')
    for (const [index, item] of Array.from(get('honorIndex').children).entries()) {
      item.classList.toggle(
        'awaiting',
        rows.some((row) => row.category === groups[index] && row.ready),
      )
    }
    const board = get('honorList')
    board.dataset.group = groups[current]
    board.replaceChildren(
      ...rows
        .filter((row) => row.category === groups[current])
        .map((row) => {
          const line = document.createElement('article')
          line.className = row.ready ? 'earned' : row.claimed ? 'collected' : ''
          const reward = rewardText(row.reward, settings.zh)
          line.innerHTML =
            '<div class="sealMark">' +
            icon(row.id) +
            '</div><div class="honorName"><h3>' +
            row.title +
            '</h3><p>' +
            row.description +
            '</p></div><div class="honorPrize">' +
            reward +
            '</div>'
          if (row.claimed) {
            const stamp = document.createElement('span')
            stamp.className = 'receipt'
            stamp.innerHTML = icon('done') + tr('Claimed', '已領取')
            stamp.tabIndex = -1
            line.append(stamp)
          } else if (row.ready) {
            const claim = document.createElement('button')
            claim.className = 'primary'
            claim.dataset.claim = row.id
            claim.textContent = tr('Claim', '領取')
            claim.setAttribute('aria-label', row.title + ' · ' + claim.textContent + ' ' + reward)
            claim.onclick = () => {
              if (!canClaimAchievement(settings, row.id)) {
                get('honorStatus').textContent = tr(
                  'Inventory full. Spend some materials or gold first.',
                  '持有數量已達上限，先消耗部分材料或金幣。',
                )
                return
              }
              if (!claimAchievement(settings, row.id, actions.save)) {
                get('honorStatus').textContent = tr(
                  'Could not save. Reward still available.',
                  '無法儲存。獎勵仍可領取。',
                )
                return
              }
              const i = Array.from(board.children).indexOf(line)
              const top = board.scrollTop
              showList()
              board.scrollTop = top
              board.children[i].querySelector('.receipt').focus({ preventScroll: true })
              if (settings.claimed.size !== rows.length)
                get('honorStatus').textContent = tr('Received ', '獲得 ') + reward
              actions.sound()
            }
            line.append(claim)
          } else {
            const gauge = document.createElement('div')
            gauge.className = 'honorProgress'
            gauge.innerHTML =
              row.value +
              ' / ' +
              row.goal +
              '<div><i style="width:' +
              (row.value / row.goal) * 100 +
              '%"></i></div>'
            line.append(gauge)
          }
          return line
        }),
    )
  }
  return { open }
}
