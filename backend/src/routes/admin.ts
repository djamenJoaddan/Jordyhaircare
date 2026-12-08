import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { config } from '../config'
import { ContactMessage, DeliveryZone, Discount, ORDER_STATUSES, Order, PAYMENT_STATUSES, Product, Subscriber, User } from '../models'
import { ah, requireAdmin } from '../lib/http'
import { HttpError, release } from '../lib/orders'

export const adminRouter = Router()
const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false })
const DUMMY = bcrypt.hashSync('dummy-password', 10) // temps de calcul constant si l'e-mail est inconnu

adminRouter.post('/auth/login', loginLimit, ah(async (req, res) => {
  const { email, password } = z.object({ email: z.string().email(), password: z.string().min(1).max(200) }).parse(req.body)
  const u = await User.findOne({ email: email.toLowerCase() })
  const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY)
  if (!u || !ok || u.role !== 'admin') throw new HttpError(401, 'Identifiants incorrects.', 'Incorrect credentials.')
  res.json({ token: jwt.sign({ sub: String(u._id) }, config.JWT_SECRET, { expiresIn: '8h' }) })
}))

adminRouter.use(requireAdmin)

adminRouter.get('/stats', ah(async (_req, res) => {
  const paid = await Order.aggregate([{ $match: { 'payment.status': 'paid', status: { $ne: 'cancelled' } } }, { $group: { _id: null, revenue: { $sum: '$total' }, n: { $sum: 1 } } }])
  const best = await Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $unwind: '$items' }, { $group: { _id: '$items.name', qty: { $sum: '$items.qty' } } }, { $sort: { qty: -1 } }, { $limit: 5 }])
  const low = await Product.find({ 'variants.stock': { $lte: 5 } }).select('name variants -_id').lean()
  res.json({ totalOrders: await Order.countDocuments(), pendingOrders: await Order.countDocuments({ status: 'pending' }), revenue: paid[0]?.revenue ?? 0, paidOrders: paid[0]?.n ?? 0, bestSellers: best, lowStock: low })
}))

adminRouter.get('/orders', ah(async (req, res) => {
  const q = z.object({ status: z.enum(ORDER_STATUSES).optional(), search: z.string().max(50).optional(), page: z.coerce.number().int().min(1).default(1) }).parse(req.query)
  const filter: Record<string, unknown> = {}
  if (q.status) filter.status = q.status
  if (q.search) { const rx = new RegExp(q.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); filter.$or = [{ number: rx }, { 'customer.fullName': rx }, { 'customer.phone': rx }] }
  const [items, total] = await Promise.all([Order.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * 25).limit(25).lean(), Order.countDocuments(filter)])
  res.json({ items, total, page: q.page })
}))

adminRouter.patch('/orders/:number', ah(async (req, res) => {
  const b = z.object({ status: z.enum(ORDER_STATUSES).optional(), paymentStatus: z.enum(PAYMENT_STATUSES).optional() }).parse(req.body)
  const o = await Order.findOne({ number: req.params.number })
  if (!o) throw new HttpError(404, 'Commande introuvable.', 'Order not found.')
  if (b.status === 'cancelled' && o.status !== 'cancelled') await release(o.items.map((i) => ({ productId: i.productId!, variantId: i.variantId!, qty: i.qty! })))
  if (o.status === 'cancelled' && b.status && b.status !== 'cancelled') throw new HttpError(409, 'Une commande annulée ne peut pas être rouverte.', 'A cancelled order cannot be reopened.')
  if (b.status) o.status = b.status
  if (b.paymentStatus && o.payment) o.payment.status = b.paymentStatus
  await o.save()
  res.json(o)
}))

const L = z.object({ fr: z.string(), en: z.string() })
const productPatch = z.object({
  name: z.string().min(2).optional(), short: L.optional(), description: L.optional(), price: z.number().int().min(0).optional(),
  salePrice: z.number().int().min(0).nullable().optional(), images: z.array(z.string().url()).optional(),
  variants: z.array(z.object({ id: z.string(), label: L, price: z.number().int().min(0), stock: z.number().int().min(0), quantity: z.number().int().min(1).optional() })).optional(),
  benefits: z.array(L).optional(), ingredients: L.optional(), directions: L.optional(), hairTypes: L.optional(),
  featured: z.boolean().optional(), published: z.boolean().optional(), seoTitle: L.optional(), seoDescription: L.optional(),
}).strict()
adminRouter.get('/products', ah(async (_req, res) => { res.json(await Product.find().select('-__v').lean()) }))
adminRouter.patch('/products/:id', ah(async (req, res) => {
  const b = productPatch.parse(req.body)
  const { salePrice, ...rest } = b
  const update: Record<string, Record<string, unknown>> = { $set: { ...rest } }
  if (salePrice === null) update.$unset = { salePrice: 1 } // retire la promotion
  else if (salePrice !== undefined) update.$set.salePrice = salePrice
  const p = await Product.findOneAndUpdate({ id: req.params.id }, update, { new: true })
  if (!p) throw new HttpError(404, 'Produit introuvable.', 'Product not found.')
  res.json(p)
}))

adminRouter.get('/delivery-zones', ah(async (_req, res) => { res.json(await DeliveryZone.find().lean()) }))
adminRouter.put('/delivery-zones', ah(async (req, res) => {
  const b = z.object({ city: z.string().min(2), fee: z.number().int().min(0), active: z.boolean().default(true) }).parse(req.body)
  res.json(await DeliveryZone.findOneAndUpdate({ city: b.city }, b, { upsert: true, new: true }))
}))
adminRouter.get('/discounts', ah(async (_req, res) => { res.json(await Discount.find().lean()) }))
adminRouter.put('/discounts', ah(async (req, res) => {
  const b = z.object({ code: z.string().min(3).max(30), percent: z.number().int().min(1).max(100), active: z.boolean().default(true), maxUses: z.number().int().min(1).optional(), expiresAt: z.coerce.date().optional() }).parse(req.body)
  const code = b.code.toUpperCase()
  res.json(await Discount.findOneAndUpdate({ code }, { ...b, code }, { upsert: true, new: true }))
}))
adminRouter.get('/messages', ah(async (_req, res) => { res.json(await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean()) }))
adminRouter.get('/subscribers', ah(async (_req, res) => { res.json(await Subscriber.find().sort({ createdAt: -1 }).lean()) }))
