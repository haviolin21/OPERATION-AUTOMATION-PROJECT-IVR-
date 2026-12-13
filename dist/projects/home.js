const gallery = document.querySelector('.cases')
const views = document.querySelectorAll('[data-layout]')
function switchView(mode){
  const layout = mode === 'list' ? 'list' : 'grid'
  gallery.dataset.mode = layout
  for (const view of views) view.setAttribute('aria-pressed',String(view.dataset.layout === layout))
}
let savedLayout
try { savedLayout = localStorage.getItem('yt-project-layout') } catch {}
switchView(savedLayout || (matchMedia('(max-width:540px)').matches ? 'list' : 'grid'))
for(const view of views) view.addEventListener('click',()=>{
  switchView(view.dataset.layout)
  try { localStorage.setItem('yt-project-layout', view.dataset.layout) } catch {}
})
const notice = document.getElementById('notice')
const share = document.getElementById('share')
let hideTimer
share.addEventListener('click', async ()=>{
  const url = new URL(location.href)
  url.hash = ''
  url.search = ''
  try {
    await navigator.clipboard.writeText(url.href)
    notice.textContent = '포트폴리오 링크를 복사했습니다.'
    clearTimeout(hideTimer)
    hideTimer = setTimeout(()=>{ notice.textContent='' }, 2500)
  } catch {
    const input = document.getElementById('address')
    input.value = url.href
    document.querySelector('dialog').showModal()
    input.select()
    input.addEventListener('click',()=>input.select(),{once:true})
  }
})
