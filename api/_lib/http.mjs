export class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
  })
}

export function errorJson(err) {
  if (err instanceof HttpError) {
    return json({ error: err.code, message: err.message }, err.status, { 'Cache-Control': 'no-store' })
  }
  console.error('[api] unexpected error:', err)
  return json(
    { error: 'server_error', message: 'Something went wrong on our side.' },
    500,
    { 'Cache-Control': 'no-store' }
  )
}

// Public origin of the site, used to build Stripe return URLs. SITE_URL pins it
// in production; otherwise it follows the host the visitor is actually on.
export function siteOrigin(request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '')
  const url = new URL(request.url)
  const host = request.headers.get('x-forwarded-host') ?? url.host
  const proto = request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')
  return `${proto.split(',')[0]}://${host.split(',')[0]}`
}

export function redirect(location, status = 303) {
  return new Response(null, { status, headers: { Location: location, 'Cache-Control': 'no-store' } })
}
