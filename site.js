// Keep the release landing page available even if the feed is offline.
async function syncDownloads() {
  const response = await fetch('releases.json', { cache: 'no-cache' })
  if (!response.ok) return
  const { tag, assets } = await response.json()
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(assets)) return
  const releases = 'https://github.com/signxer/Moisten/releases/'
  const mirror = 'https://v4.gh-proxy.org/'
  for (const [id, name, suffix] of [
    ['mac', 'native-macOS-dmg', 'native-macOS.dmg'],
    ['win', 'Windows-zip', 'Windows.zip']
  ]) {
    const file = 'Moisten-' + tag.slice(1) + '-' + suffix
    if (assets.some(a => a?.name === name && a.file === file && a.size > 0)) {
      const button = document.getElementById(id)
      button.href = mirror + releases + 'download/' + tag + '/' + file
      button.title = '镜像下载 · v4.gh-proxy.org'
      button.referrerPolicy = 'no-referrer'
    }
  }
  const version = document.getElementById('version')
  version.textContent = tag
  version.href = releases + 'tag/' + tag
  version.title = 'GitHub 直连下载'
  version.setAttribute('aria-label', tag + ' · GitHub 直连下载')
}
syncDownloads().catch(() => {})
