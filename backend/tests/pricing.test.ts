import { describe, expect, it } from 'vitest'
import { computeTotals, makeOrderNumber } from '../src/lib/pricing'

describe('computeTotals', () => {
  it('additionne les lignes et la livraison', () => {
    expect(computeTotals([{ unitPrice: 5000, qty: 2 }, { unitPrice: 3500, qty: 1 }], 0, 1000)).toEqual({ subtotal: 13500, discount: 0, deliveryFee: 1000, total: 14500 })
  })
  it('applique la remise sur le sous-total uniquement, pas sur la livraison', () => {
    const t = computeTotals([{ unitPrice: 5000, qty: 2 }], 10, 1000)
    expect(t.discount).toBe(1000); expect(t.total).toBe(10000)
  })
  it('arrondit la remise à l’entier', () => { expect(computeTotals([{ unitPrice: 3333, qty: 1 }], 10, 0).discount).toBe(333) })
  it('borne le pourcentage entre 0 et 100', () => {
    expect(computeTotals([{ unitPrice: 1000, qty: 1 }], 250, 0).total).toBe(0)
    expect(computeTotals([{ unitPrice: 1000, qty: 1 }], -5, 0).total).toBe(1000)
  })
  it('un panier vide vaut la livraison', () => { expect(computeTotals([], 0, 0).total).toBe(0) })
})

describe('makeOrderNumber', () => {
  it('a le format JH-AAMMJJ-XXXX', () => { expect(makeOrderNumber(new Date('2026-10-10T10:00:00Z'), () => 0)).toBe('JH-261010-AAAA') })
  it('n’utilise pas de caractères ambigus', () => { expect(makeOrderNumber(new Date(), () => 0.99)).toMatch(/^JH-\d{6}-[A-HJ-NP-Z2-9]{4}$/) })
})
