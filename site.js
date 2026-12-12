const $ = id => document.getElementById(id)
const root = document.documentElement
const preview = document.querySelector('dialog')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const base = 'https://github.com/signxer/Moisten/releases/'
let platform = 'qt'
let dark = true
try { dark = localStorage.getItem('appearance') !== 'light' } catch {}

function showPreview(animate = true) {
  const image = $('shot')
  const mode = dark ? 'dark' : 'light'
  image.src = 'assets/' + platform + '-' + mode + '.png'
  const [title, hint] = {
    qt: ['Windows 工作台', '点击左上角菜单可收起侧栏，左下角显示登录用户名。'],
    'native-logs': ['macOS 原生工作台', '按 ⌥⌘L 展开日志，搜索或筛选当前任务的记录。图为此前版本的工作台。'],
    goals: ['Windows 学习目标', '收起侧栏仍能切换页面。Windows 和 Mac 都可在自动学习中选择停止依据。']
  }[platform]
  image.alt = title + (dark ? ' · 深色' : ' · 浅色')
  $('shot-note').textContent = hint
  if (animate && !reduce.matches) image.animate([{opacity:.55,transform:'scale(.992)'},{opacity:1,transform:'scale(1)'}], {duration:290,easing:'ease-out'})
}
function applyTheme() {
  root.dataset.theme = dark ? 'dark' : 'light'
  $('theme').setAttribute('aria-label', dark ? '切换浅色外观' : '切换深色外观')
  $('theme').querySelector('use').setAttribute('href',dark ? '#sun' : '#moon')
  document.querySelector('[name=theme-color]').content = dark ? '#071323' : '#f5faff'
  document.querySelector('.logo img').src = dark ? 'icon-dark.png' : 'icon.png'
  showPreview(false)
  Flux.mount($('pages'),dark)
}
$('theme').onclick = () => {
  dark = !dark
  applyTheme()
  try { localStorage.setItem('appearance',root.dataset.theme) } catch {}
}
document.querySelectorAll('[data-system]').forEach(button => {
  button.onclick = () => {
    platform = button.dataset.system
    for (const option of button.parentNode.children) option.setAttribute('aria-pressed', option === button)
    showPreview()
  }
})
$('enlarge').onclick = () => {
  preview.querySelector('img').alt = $('shot').alt
  preview.querySelector('img').src = $('shot').src
  preview.showModal()
}
preview.onclick = e => { if (e.target === preview) preview.close() }
$('pages').onclick = () => Flux.pulse()

const packages = [
  ['native-macOS-dmg','macOS 原生版','native-macOS.dmg','mac','macOS 26+ · Apple 芯片'],
  ['Windows-zip','Windows 10 / 11','Windows.zip','win','64 位']
]
async function load() {
  const res = await fetch('releases.json',{cache:'no-cache'})
  if (!res.ok) throw Error('No manifest')
  const {tag,assets} = await res.json()
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(assets)) throw Error('Bad manifest')
  const url = base + 'download/' + tag + '/'
  const rows = document.createDocumentFragment()
  for (const [key,label,suffix,button,system] of packages) {
    const asset = assets.find(a => a?.name === key && a.file === 'Moisten-' + tag.slice(1) + '-' + suffix && a.size > 0)
    if (!asset) continue
    const direct = url + asset.file
    const meta = suffix.split('.').pop().toUpperCase() + ' · ' + (asset.size / 1048576).toFixed(1) + ' MiB'
    if (button) {
      $(button).href = direct
      $(button).querySelector('small').textContent = (button === 'mac' ? 'macOS 26+ · Apple 芯片' : 'ZIP · ' + meta.split(' · ')[1])
    }
    const row = document.createElement('div')
    row.className = 'file'
    const info = document.createElement('div')
    const hint = document.createElement('small')
    hint.textContent = system + ' · ' + meta
    info.append(label,hint)
    row.append(info)
    for (const [name,link] of [['直连',direct],['镜像','https://v4.gh-proxy.org/' + direct]]) {
      const a = document.createElement('a')
      a.href = link
      a.textContent = name
      a.setAttribute('aria-label',label + ' ' + name)
      row.append(a)
    }
    rows.append(row)
  }
  if (!rows.childElementCount) throw Error('No packages')
  $('list').replaceChildren(rows)
  $('release').href = base + 'tag/' + tag
  $('release').querySelector('span').textContent = tag
  if (assets.some(a => a.sha256)) $('hashes').href = url + 'SHA256SUMS.txt'
}
load().catch(() => { $('release').querySelector('span').textContent = '前往 GitHub' })
applyTheme()
