// The installer is published as a GitHub Release asset by
// .github/workflows/release.yml. DOWNLOAD_URL overrides it (e.g. a CDN).
const REPO = process.env.RELEASE_REPO ?? 'andrewfowl/deardiary'

export async function getLatestRelease() {
  if (process.env.DOWNLOAD_URL) {
    return { available: true, url: process.env.DOWNLOAD_URL, version: process.env.DOWNLOAD_VERSION ?? null }
  }
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'deardiary-website' }
  })
  if (!res.ok) return { available: false }
  const release = await res.json()
  const assets = release.assets ?? []
  const asset =
    assets.find((a) => /^DearDiary-Setup-.+\.exe$/i.test(a.name)) ?? assets.find((a) => a.name.endsWith('.exe'))
  if (!asset) return { available: false }
  return {
    available: true,
    version: String(release.tag_name ?? '').replace(/^v/, ''),
    url: asset.browser_download_url,
    size: asset.size,
    date: release.published_at,
    sha256: asset.digest?.startsWith('sha256:') ? asset.digest.slice(7) : null
  }
}
