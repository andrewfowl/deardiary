import { json } from './_lib/http.mjs'
import { getLatestRelease } from './_lib/release.mjs'

export async function GET() {
  const info = await getLatestRelease().catch(() => ({ available: false }))
  return json(info, 200, { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' })
}
