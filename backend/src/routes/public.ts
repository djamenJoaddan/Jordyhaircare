import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { ContactMessage, DeliveryZone, Order, Product, Subscriber } from '../models'
import { ah } from '../lib/http'
import { HttpError, createOrder, orderInput } from '../lib/orders'

export const publicRouter = Router()
const strict = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false })

publicRouter.get('/health', (_req, res) => { res.json({ ok: true }) })

publicRouter.get('/products', ah(async (_req, res) => { res.json(await Product.find({ published: true }).select('-_id -__v').lean()) }))
publicRouter.get('/products/:slug', ah(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, published: true }).select('-_id -__v').lean()
  if (!p) throw new HttpError(404, 'Produit introuvable.', 'Product not found.')
  res.json(p)
}))
publicRouter.get('/delivery-zones', ah(async (_req, res) => { res.json(await DeliveryZone.find({ active: true }).select('city fee -_id').lean()) }))

publicRouter.post('/orders', strict, ah(async (req, res) => {
  const order = await createOrder(orderInput.parse(req.body))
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
