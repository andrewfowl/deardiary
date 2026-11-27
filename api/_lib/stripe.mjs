// Minimal Stripe REST client. The site has no dependencies, so this talks to
// the API with fetch and form-encoded bodies instead of the stripe package.
import { HttpError } from './http.mjs'

const API = 'https://api.stripe.com/v1'

function encode(value, prefix, out = new URLSearchParams()) {
  if (value === undefined || value === null) return out
  if (Array.isArray(value)) {
    value.forEach((item, i) => encode(item, `${prefix}[${i}]`, out))
  } else if (typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      encode(item, prefix ? `${prefix}[${key}]` : key, out)
    }
  } else {
    out.append(prefix, String(value))
  }
  return out
}

export function isLiveMode() {
  return (process.env.STRIPE_SECRET_KEY ?? '').startsWith('sk_live_')
}

export async function stripe(method, path, params, { idempotencyKey } = {}) {
  const secret = process.env.STRIPE_SECRET_KEY
  if (!secret) throw new HttpError(503, 'payments_unconfigured', 'Payments are not configured yet.')

  const url = new URL(API + path)
  const headers = { Authorization: `Bearer ${secret}` }
  let body
  if (method === 'GET') {
    if (params) url.search = encode(params).toString()
  } else {
    headers['Content-Type'] = 'application/x-www-form-urlencoded'
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey
    body = encode(params ?? {}).toString()
  }

  const res = await fetch(url, { method, headers, body })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const code = res.status === 404 ? 'not_found' : 'stripe_error'
    throw new HttpError(res.status === 404 ? 404 : 502, code, data.error?.message ?? 'Stripe request failed.')
  }
  return data
}
