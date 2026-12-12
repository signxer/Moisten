// Keep the release landing page available even if the feed is offline.
async function syncDownloads() {
  const response = await fetch('releases.json', { cache: 'no-cache' })
  if (!response.ok) return
  const { tag, assets } = await response.json()
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(assets)) return
  const releases = 'https://github.com/signxer/Moisten/releases/'
  for (const [id, name, suffix] of [
    ['mac', 'native-macOS-dmg', 'native-macOS.dmg'],
    ['win', 'Windows-zip', 'Windows.zip']
  ]) {
    const file = 'Moisten-' + tag.slice(1) + '-' + suffix
    if (assets.some(a => a.name === name && a.file === file && a.size > 0)) {
      document.getElementById(id).href = releases + 'download/' + tag + '/' + file
    }
  }
  const version = document.getElementById('version')
  version.textContent = tag
  version.href = releases + 'tag/' + tag
}
syncDownloads().catch(() => {})
