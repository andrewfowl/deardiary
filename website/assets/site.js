// Buy buttons are plain forms posting to /api/checkout, so they work without
// JavaScript. This only adds feedback around them.
const MESSAGES = {
  canceled: "Checkout canceled. You weren't charged, and your trial keeps running.",
  error: "We couldn't open checkout just now. Please try again in a moment, or email support@deardiary.app."
}

const notice = document.getElementById('checkout-notice')
const status = new URLSearchParams(location.search).get('checkout')
if (notice && Object.hasOwn(MESSAGES, status)) {
  notice.textContent = MESSAGES[status]
  notice.dataset.tone = status
  notice.hidden = false
}

const forms = document.querySelectorAll('form[data-checkout]')

forms.forEach((form) => {
  const button = form.querySelector('button')
  button.dataset.label = button.textContent
  form.addEventListener('submit', () => {
    button.disabled = true
    button.textContent = 'Opening checkout…'
  })
})

// Coming back from Stripe with the Back button restores this page from the
// back/forward cache with the buttons still disabled.
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return
  forms.forEach((form) => {
    const button = form.querySelector('button')
    button.disabled = false
    button.textContent = button.dataset.label
  })
})
