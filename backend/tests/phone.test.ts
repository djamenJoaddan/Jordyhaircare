// Validation du téléphone : doit accepter les mêmes formats que le formulaire du site.
import { describe, expect, it } from 'vitest'
import { isCameroonMobile } from '../src/lib/orders'

describe('isCameroonMobile', () => {
  it.each(['6 12 34 56 78', '612345678', '+237 6 12 34 56 78', '237 612 345 678', '+237612345678', '6.12.34.56.78', '612-34-56-78'])('accepte %s', (v) => {
    expect(isCameroonMobile(v)).toBe(true)
  })
  it.each(['12345', '61234567', '6123456789', '712345678', '+237 7 12 34 56 78', 'abc', ''])('refuse %s', (v) => {
    expect(isCameroonMobile(v)).toBe(false)
  })
})
