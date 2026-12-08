import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { ContactMessage, DeliveryZone, Discount, Order, Product, ProductImage, Subscriber } from '../models'
import { ah } from '../lib/http'
import { HttpError, createOrder, orderInput } from '../lib/orders'
import { sendOrderAlert } from '../lib/notify'
import { getSettings, publicSettings } from '../lib/settings'

export const publicRouter = Router()
const strict = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false })

publicRouter.get('/health', (_req, res) => { res.json({ ok: true }) })

publicRouter.get('/products', ah(async (_req, res) => { res.json(await Product.find({ published: true }).select('-_id -__v').lean()) }))
publicRouter.get('/products/:slug', ah(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, published: true }).select('-_id -__v').lean()
  if (!p) throw new HttpError(404, 'Produit introuvable.', 'Product not found.')
  res.json(p)
}))
// Réglages publics de la boutique (textes, contacts, paiements, FAQ, pages légales).
publicRouter.get('/settings', ah(async (_req, res) => { res.json(publicSettings(await getSettings())) }))

// Vérifie un code promo sans exposer la liste des codes.
const codeCheck = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false })
publicRouter.get('/discounts/:code', codeCheck, ah(async (req, res) => {
  const code = z.string().trim().min(1).max(30).parse(req.params.code).toUpperCase()
  const d = await Discount.findOne({ code, active: true }).lean()
  const ok = d && (!d.expiresAt || d.expiresAt > new Date()) && (d.maxUses == null || (d.uses ?? 0) < d.maxUses)
  if (!ok) throw new HttpError(404, 'Ce code n’est pas valide.', 'This code is not valid.')
  res.json({ code: d.code, percent: d.percent })
}))

// Photos des produits.
publicRouter.get('/images/:id', ah(async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw new HttpError(404, 'Image introuvable.', 'Image not found.')
  const img = await ProductImage.findById(req.params.id).lean()
  if (!img) throw new HttpError(404, 'Image introuvable.', 'Image not found.')
  res.set({ 'Content-Type': img.contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'Cross-Origin-Resource-Policy': 'cross-origin' })
  res.send(Buffer.from(img.data.buffer ?? img.data))
}))

publicRouter.get('/delivery-zones', ah(async (_req, res) => { res.json(await DeliveryZone.find({ active: true }).select('city fee -_id').lean()) }))

publicRouter.post('/orders', strict, ah(async (req, res) => {
  const order = await createOrder(orderInput.parse(req.body))
  void sendOrderAlert(order) // en arrière-plan : n'attend pas l'e-mail pour répondre
  res.status(201).json({ number: order.number, total: order.total, subtotal: order.subtotal, discount: order.discount, deliveryFee: order.deliveryFee, status: order.status, paymentMethod: order.payment?.method })
}))

// Suivi : le numéro ET le téléphone sont requis, pour ne rien divulguer à un tiers.
const digits = (s: string) => s.replace(/\D/g, '').replace(/^237/, '')
publicRouter.get('/orders/track', strict, ah(async (req, res) => {
  const q = z.object({ number: z.string().min(6).max(30), phone: z.string().min(8).max(20) }).parse(req.query)
  const o = await Order.findOne({ number: q.number.toUpperCase() }).lean()
  if (!o || digits(o.customer?.phone ?? '') !== digits(q.phone)) throw new HttpError(404, 'Commande introuvable.', 'Order not found.')
  res.json({ number: o.number, status: o.status, paymentStatus: o.payment?.status, total: o.total, createdAt: o.createdAt })
}))

publicRouter.post('/contact', strict, ah(async (req, res) => {
  const b = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().optional().or(z.literal('')), phone: z.string().max(25).optional(), message: z.string().trim().min(5).max(2000) }).parse(req.body)
  await ContactMessage.create(b)
  res.status(201).json({ ok: true })
}))

publicRouter.post('/newsletter', strict, ah(async (req, res) => {
  const { email } = z.object({ email: z.string().email() }).parse(req.body)
  await Subscriber.updateOne({ email: email.toLowerCase() }, { $setOnInsert: { email: email.toLowerCase() } }, { upsert: true })
  res.status(201).json({ ok: true })
}))
