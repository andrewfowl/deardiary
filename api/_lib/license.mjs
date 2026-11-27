// Signs DDRY- license keys in the exact format the app verifies offline
// (see src/shared/license.ts and scripts/issue-license.mjs).
import { createPrivateKey, sign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HttpError } from './http.mjs'
import { isLiveMode } from './stripe.mjs'

const DEV_KEY_PATH = join(process.cwd(), 'server/dev-keys/license-private.pem')

function signingKey() {
  const pem = process.env.LICENSE_PRIVATE_KEY_PEM
  if (pem) return createPrivateKey(pem.replace(/\\n/g, '\n'))
  // The dev private key is public in the repo, so keys it signs can be forged.
  // Never use it once real money is being taken.
  if (isLiveMode()) {
    throw new HttpError(503, 'license_unconfigured', 'License signing is not configured yet.')
  }
  return createPrivateKey(readFileSync(DEV_KEY_PATH, 'utf8'))
}

export function createLicenseKey({ email, plan, iat, exp }) {
  const body = Buffer.from(JSON.stringify({ email, plan, iat, exp })).toString('base64url')
  const sig = sign(null, Buffer.from(body, 'utf8'), signingKey()).toString('base64url')
  return `DDRY-${body}.${sig}`
}
