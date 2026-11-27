import { redirect, siteOrigin } from './_lib/http.mjs'
import { getLatestRelease } from './_lib/release.mjs'

export async function GET(request) {
  const info = await getLatestRelease().catch(() => ({ available: false }))
  if (info.available) return redirect(info.url, 302)
  return redirect(`${siteOrigin(request)}/download.html?unavailable=1`, 302)
}
