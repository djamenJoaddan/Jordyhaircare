import { z } from 'zod'
import { Discount, DeliveryZone, Order, Product } from '../models'
import { computeTotals, makeOrderNumber } from './pricing'
import { getSettings } from './settings'

export class HttpError extends Error { constructor(public status: number, message: string, public messageEn?: string) { super(message) } }

// Mobile camerounais : 9 chiffres commençant par 6, préfixe +237 facultatif.
// Espaces, points et tirets ignorés, comme sur le site : « 6 12 34 56 78 » est accepté.
export const isCameroonMobile = (v: string) => /^(\+?237)?6\d{8}$/.test(v.replace(/[\s.-]/g, ''))

export const orderInput = z.object({
  items: z.array(z.object({ productId: z.string(), variantId: z.string(), qty: z.number().int().min(1).max(50) })).min(1).max(20),
  customer: z.object({ fullName: z.string().trim().min(2).max(100), email: z.string().trim().email().optional().or(z.literal('')), phone: z.string().trim().refine(isCameroonMobile) }),
  delivery: z.object({ method: z.enum(['delivery', 'pickup']), city: z.string().min(1).max(60), quarter: z.string().max(100).optional(), address: z.string().max(300).optional(), notes: z.string().max(300).optional() }),
  payment: z.object({ method: z.enum(['cod', 'mtn', 'orange']), reference: z.string().trim().max(60).optional() }),
  discountCode: z.string().trim().max(30).optional(),
}).superRefine((v, ctx) => {
  if (v.delivery.method === 'delivery' && (!v.delivery.quarter || !v.delivery.address)) ctx.addIssue({ code: 'custom', path: ['delivery'], message: 'Quartier et adresse requis pour la livraison.' })
})
export type OrderInput = z.infer<typeof orderInput>

// Réserve le stock de façon atomique : la décrémentation n'a lieu que si le stock suffit.
async function reserve(lines: { productId: string; variantId: string; qty: number }[]) {
  const done: typeof lines = []
  for (const l of lines) {
    const r = await Product.updateOne(
      { id: l.productId, published: true, variants: { $elemMatch: { id: l.variantId, stock: { $gte: l.qty } } } },
      { $inc: { 'variants.$.stock': -l.qty } },
    )
    if (r.modifiedCount !== 1) { await release(done); throw new HttpError(409, 'Stock insuffisant pour un des produits. Mettez à jour votre panier.', 'Not enough stock for one of the products. Please update your cart.') }
    done.push(l)
  }
}
export async function release(lines: { productId: string; variantId: string; qty: number }[]) {
  for (const l of lines) await Product.updateOne({ id: l.productId, 'variants.id': l.variantId }, { $inc: { 'variants.$.stock': l.qty } })
}

export async function createOrder(input: OrderInput) {
  // Les prix viennent TOUJOURS de la base, jamais du client.
  const merged = new Map<string, { productId: string; variantId: string; qty: number }>()
  for (const i of input.items) {
    const k = `${i.productId}:${i.variantId}`
    merged.set(k, { ...i, qty: (merged.get(k)?.qty ?? 0) + i.qty })
  }
  const lines = [...merged.values()]
  const products = await Product.find({ id: { $in: lines.map((l) => l.productId) }, published: true })
  const priced = lines.map((l) => {
    const p = products.find((x) => x.id === l.productId)
    const v = p?.variants.find((x) => x.id === l.variantId)
    if (!p || !v) throw new HttpError(400, 'Produit ou format introuvable.', 'Product or size not found.')
    const unitPrice = p.salePrice != null && p.variants.length === 1 ? p.salePrice : v.price
    return { ...l, name: p.name, variantLabel: v.label?.fr ?? '', unitPrice }
  })

  // Moyens de paiement et retrait : ceux activés dans l'admin uniquement.
  const settings = await getSettings()
  if (!settings.payments[input.payment.method].enabled) throw new HttpError(400, 'Ce moyen de paiement n’est pas disponible.', 'This payment method is not available.')
  if (input.delivery.method === 'pickup' && !settings.pickup.enabled) throw new HttpError(400, 'Le retrait n’est pas disponible.', 'Pickup is not available.')

  let fee = 0
  if (input.delivery.method === 'delivery') {
    const zone = await DeliveryZone.findOne({ city: input.delivery.city, active: true })
    if (!zone) throw new HttpError(400, 'Nous ne livrons pas encore dans cette ville.', 'We do not deliver to this city yet.')
    fee = zone.fee
  }

  let pct = 0, code: string | undefined
  if (input.discountCode) {
    const d = await Discount.findOne({ code: input.discountCode.toUpperCase(), active: true })
    const ok = d && (!d.expiresAt || d.expiresAt > new Date()) && (d.maxUses == null || d.uses < d.maxUses)
    if (!ok) throw new HttpError(400, 'Code promo invalide ou expiré.', 'Invalid or expired promo code.')
    pct = d.percent; code = d.code
  }
  const totals = computeTotals(priced, pct, fee)

  await reserve(lines)
  try {
    if (code) await Discount.updateOne({ code }, { $inc: { uses: 1 } })
    const order = await Order.create({
      number: makeOrderNumber(), items: priced.map(({ productId, variantId, name, variantLabel, unitPrice, qty }) => ({ productId, variantId, name, variantLabel, unitPrice, qty })),
      customer: input.customer, delivery: input.delivery, payment: { method: input.payment.method, reference: input.payment.reference, status: 'pending' },
      subtotal: totals.subtotal, discountCode: code, discount: totals.discount, deliveryFee: totals.deliveryFee, total: totals.total, status: 'pending',
    })
    return order
  } catch (e) {
    await release(lines)
    throw e
  }
}
