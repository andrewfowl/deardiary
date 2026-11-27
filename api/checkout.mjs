import { randomUUID } from 'node:crypto'
import { redirect, siteOrigin } from './_lib/http.mjs'
import { PLANS } from './_lib/plans.mjs'
import { stripe } from './_lib/stripe.mjs'

export async function POST(request) {
  const origin = siteOrigin(request)
  const form = await request.formData().catch(() => null)
  const planId = form?.get('plan')
  const plan = typeof planId === 'string' && Object.hasOwn(PLANS, planId) ? PLANS[planId] : null
  if (!plan) return redirect(`${origin}/#pricing`)

  const lineItem = {
    quantity: 1,
    price_data: {
      currency: 'usd',
      unit_amount: plan.amountCents,
      product_data: { name: plan.name, description: plan.description },
      ...(plan.interval && { recurring: { interval: plan.interval } })
    }
  }

  try {
    const session = await stripe(
      'POST',
      '/checkout/sessions',
      {
        mode: plan.mode,
        line_items: [lineItem],
        success_url: `${origin}/activate.html?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?checkout=canceled#pricing`,
        allow_promotion_codes: true,
        metadata: { plan: planId },
        ...(plan.mode === 'payment'
          ? { customer_creation: 'always', invoice_creation: { enabled: true } }
          : { subscription_data: { metadata: { plan: planId } } })
      },
      { idempotencyKey: randomUUID() }
    )
    return redirect(session.url)
  } catch (err) {
    console.error('[checkout] could not create session:', err.message)
    return redirect(`${origin}/?checkout=error#pricing`)
  }
}

export function GET(request) {
  return redirect(`${siteOrigin(request)}/#pricing`)
}
