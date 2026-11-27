// Source of truth for what checkout charges. The browser only ever sends a plan
// id; prices are never taken from the client.
export const PLANS = {
  lifetime: {
    name: 'DearDiary Lifetime',
    description: 'A DearDiary license for two of your own Windows PCs, with every future update.',
    amountCents: 4900,
    mode: 'payment'
  },
  annual: {
    name: 'DearDiary Annual',
    description: 'A yearly DearDiary license for two of your own Windows PCs. Cancel anytime.',
    amountCents: 1900,
    mode: 'subscription',
    interval: 'year'
  }
}
