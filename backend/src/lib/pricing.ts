// Calcul des totaux : pur et testable. Tous les montants sont des entiers en FCFA.
export interface PricedLine { unitPrice: number; qty: number }
export interface Totals { subtotal: number; discount: number; deliveryFee: number; total: number }

export function computeTotals(lines: PricedLine[], discountPercent: number, deliveryFee: number): Totals {
  const subtotal = lines.reduce((t, l) => t + l.unitPrice * l.qty, 0)
  const pct = Math.min(Math.max(discountPercent, 0), 100)
  const discount = Math.round((subtotal * pct) / 100)
  return { subtotal, discount, deliveryFee, total: subtotal - discount + deliveryFee }
}

export function makeOrderNumber(now = new Date(), rand = Math.random): string {
  const d = now.toISOString().slice(2, 10).replace(/-/g, '')
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = ''
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(rand() * alphabet.length)]
  return `JH-${d}-${s}`
}
