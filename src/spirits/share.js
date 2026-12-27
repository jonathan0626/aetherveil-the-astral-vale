const zh = document.documentElement.lang === 'zh-Hant'
const t = (en, tw) => (zh ? tw : en)
const button = document.querySelector('#share')
const label = button.querySelector('span')
const notice = document.querySelector('#notice')
const manual = document.querySelector('#manual')
const url = new URL(location.pathname, location.origin).href
label.textContent = navigator.share ? t('Share', '分享') : t('Copy link', '複製連結')
button.hidden = false
button.onclick = async () => {
  notice.textContent = ''
  manual.hidden = true
  if (navigator.share) {
    try {
      await navigator.share({ title: document.title, url })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    notice.textContent = t('Link copied.', '已複製連結。')
  } catch {
    manual.value = url
    manual.hidden = false
    manual.setAttribute('aria-label', t('Share link', '分享連結'))
    notice.textContent = t('Copy the link below.', '請複製下方連結。')
    manual.focus()
    manual.select()
  }
}
