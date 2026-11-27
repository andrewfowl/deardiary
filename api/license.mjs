// Returns the license key for a completed Checkout session. Keys are derived
// from Stripe on every request, so nothing needs storing: revisiting the
// activation link after an annual renewal returns a key with the new expiry.
import { errorJson, HttpError, json } from './_lib/http.mjs'
import { createLicenseKey } from './_lib/license.mjs'
import { stripe } from './_lib/stripe.mjs'

const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,250}$/
const RENEWAL_GRACE_MS = 7 * 24 * 60 * 60_000
const ACTIVE_SUBSCRIPTION = new Set(['active', 'trialing', 'past_due'])

export async function GET(request) {
  try {
    const sessionId = new URL(request.url).searchParams.get('session_id') ?? ''
    if (!SESSION_ID.test(sessionId)) {
      throw new HttpError(400, 'invalid_session', 'That checkout link is not valid.')
    }

    const session = await stripe('GET', `/checkout/sessions/${sessionId}`, { expand: ['subscription'] })
    if (session.status !== 'complete' || session.payment_status === 'unpaid') {
      return json({ error: 'pending', message: 'Payment is still processing.' }, 202, { 'Cache-Control': 'no-store' })
    }

    const email = session.customer_details?.email ?? session.customer_email
    if (!email) throw new HttpError(422, 'missing_email', 'This checkout has no email address.')

    const isAnnual = session.mode === 'subscription'
    let exp = null
    if (isAnnual) {
      const sub = session.subscription
      if (!sub || !ACTIVE_SUBSCRIPTION.has(sub.status)) {
        throw new HttpError(410, 'subscription_inactive', 'This subscription is no longer active.')
      }
      const periodEnd = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end
      if (!periodEnd) throw new HttpError(502, 'stripe_error', 'Could not read the subscription period.')
      exp = periodEnd * 1000 + RENEWAL_GRACE_MS
    }

    const plan = isAnnual ? 'annual' : 'lifetime'
    const key = createLicenseKey({ email, plan, iat: session.created * 1000, exp })
    return json({ key, email, plan, expiresAt: exp }, 200, { 'Cache-Control': 'no-store' })
  } catch (err) {
    return errorJson(err)
  }
}
