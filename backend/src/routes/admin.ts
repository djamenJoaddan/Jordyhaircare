import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { config } from '../config'
import { ContactMessage, DeliveryZone, Discount, ORDER_STATUSES, Order, PAYMENT_STATUSES, Product, ProductImage, Subscriber, User } from '../models'
import { ah, requireAdmin } from '../lib/http'
import { HttpError, release } from '../lib/orders'
import { MAX_IMAGES_PER_PRODUCT, decodeImage, imageUrl } from '../lib/images'
import { getSettings, saveSettings } from '../lib/settings'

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

// ---------- Réglages de la boutique ----------
adminRouter.get('/settings', ah(async (_req, res) => { res.json(await getSettings()) }))
adminRouter.put('/settings', ah(async (req, res) => { res.json(await saveSettings(req.body)) }))

// ---------- Produits ----------
const L = (max = 2000) => z.object({ fr: z.string().trim().max(max).default(''), en: z.string().trim().max(max).default('') })
const slugRx = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const imageRef = z.string().refine((v) => /^\/api\/images\/[a-f0-9]{24}$/.test(v) || /^https:\/\//.test(v), 'Image invalide')
const variantInput = z.object({ id: z.string().trim().regex(/^[a-zA-Z0-9_-]{1,40}$/), label: L(60), price: z.number().int().min(0), stock: z.number().int().min(0), quantity: z.number().int().min(1).optional() })
const productFields = {
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(80).regex(slugRx, 'Lettres minuscules, chiffres et tirets uniquement'),
  category: z.string().trim().toLowerCase().max(40).regex(slugRx, 'Lettres minuscules, chiffres et tirets uniquement'),
  categoryLabel: L(60), short: L(300), description: L(3000),
  salePrice: z.number().int().min(0).nullable(),
  images: z.array(imageRef).max(MAX_IMAGES_PER_PRODUCT),
  variants: z.array(variantInput).min(1).max(20).refine((v) => new Set(v.map((x) => x.id)).size === v.length, 'Identifiants de formats en double'),
  benefits: z.array(L(300)).max(12), ingredients: L(3000), directions: L(3000), hairTypes: L(500),
  featured: z.boolean(), published: z.boolean(), seoTitle: L(120), seoDescription: L(300),
}
const productCreate = z.object({ ...productFields, salePrice: productFields.salePrice.optional(), images: productFields.images.default([]) })
  .partial({ short: true, description: true, benefits: true, ingredients: true, directions: true, hairTypes: true, featured: true, published: true, seoTitle: true, seoDescription: true }).strict()
export const productPatch = z.object(productFields).partial().strict()
const minVariantPrice = (v: { price: number }[]) => Math.min(...v.map((x) => x.price))
const slugTaken = async (slug: string, exceptId?: string) => !!(await Product.exists({ slug, ...(exceptId ? { id: { $ne: exceptId } } : {}) }))
const imagesToDelete = (before: string[], after: string[]) => before.filter((u) => !after.includes(u)).map((u) => u.split('/').pop()!).filter((id) => /^[a-f0-9]{24}$/.test(id))

adminRouter.get('/products', ah(async (_req, res) => { res.json(await Product.find().sort({ createdAt: 1 }).select('-__v').lean()) }))

adminRouter.post('/products', ah(async (req, res) => {
  const b = productCreate.parse(req.body)
  if (await slugTaken(b.slug)) throw new HttpError(409, 'Cette adresse (slug) est déjà utilisée par un autre produit.', 'This slug is already used by another product.')
  const { salePrice, ...rest } = b
  const p = await Product.create({ ...rest, ...(salePrice != null ? { salePrice } : {}), id: `p-${Date.now().toString(36)}`, price: minVariantPrice(b.variants), published: b.published ?? false })
  res.status(201).json(p)
}))

adminRouter.patch('/products/:id', ah(async (req, res) => {
  const b = productPatch.parse(req.body)
  const before = await Product.findOne({ id: req.params.id }).lean()
  if (!before) throw new HttpError(404, 'Produit introuvable.', 'Product not found.')
  if (b.slug && (await slugTaken(b.slug, req.params.id))) throw new HttpError(409, 'Cette adresse (slug) est déjà utilisée par un autre produit.', 'This slug is already used by another product.')
  const { salePrice, ...rest } = b
  const update: Record<string, Record<string, unknown>> = { $set: { ...rest, ...(b.variants ? { price: minVariantPrice(b.variants) } : {}) } }
  if (salePrice === null) update.$unset = { salePrice: 1 } // retire la promotion
  else if (salePrice !== undefined) update.$set.salePrice = salePrice
  const p = await Product.findOneAndUpdate({ id: req.params.id }, update, { returnDocument: 'after' })
  // Photos retirées de la liste : supprimées de la base.
  if (b.images) await ProductImage.deleteMany({ _id: { $in: imagesToDelete(before.images ?? [], b.images) }, productId: req.params.id })
  res.json(p)
}))

adminRouter.delete('/products/:id', ah(async (req, res) => {
  const p = await Product.findOneAndDelete({ id: req.params.id })
  if (!p) throw new HttpError(404, 'Produit introuvable.', 'Product not found.')
  await ProductImage.deleteMany({ productId: req.params.id })
  res.json({ ok: true }) // les commandes passées gardent le nom et le prix du produit
}))

adminRouter.post('/products/:id/images', ah(async (req, res) => {
  const { data } = z.object({ data: z.string().max(2_100_000) }).parse(req.body)
  const p = await Product.findOne({ id: req.params.id })
  if (!p) throw new HttpError(404, 'Produit introuvable.', 'Product not found.')
  if ((p.images?.length ?? 0) >= MAX_IMAGES_PER_PRODUCT) throw new HttpError(400, `${MAX_IMAGES_PER_PRODUCT} photos maximum par produit.`, `${MAX_IMAGES_PER_PRODUCT} photos maximum per product.`)
  const img = decodeImage(data)
  const doc = await ProductImage.create({ productId: p.id, contentType: img.contentType, data: img.data, size: img.data.length })
  const url = imageUrl(String(doc._id))
  await Product.updateOne({ id: p.id }, { $push: { images: url } })
  res.status(201).json({ url })
}))

adminRouter.get('/delivery-zones', ah(async (_req, res) => { res.json(await DeliveryZone.find().lean()) }))
adminRouter.put('/delivery-zones', ah(async (req, res) => {
  const b = z.object({ city: z.string().min(2), fee: z.number().int().min(0), active: z.boolean().default(true) }).parse(req.body)
  res.json(await DeliveryZone.findOneAndUpdate({ city: b.city }, b, { upsert: true, returnDocument: 'after' }))
}))
adminRouter.delete('/delivery-zones/:city', ah(async (req, res) => {
  const r = await DeliveryZone.deleteOne({ city: req.params.city })
  if (!r.deletedCount) throw new HttpError(404, 'Ville introuvable.', 'City not found.')
  res.json({ ok: true })
}))
adminRouter.get('/discounts', ah(async (_req, res) => { res.json(await Discount.find().lean()) }))
adminRouter.put('/discounts', ah(async (req, res) => {
  const b = z.object({ code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_-]+$/), percent: z.number().int().min(1).max(100), active: z.boolean().default(true), maxUses: z.number().int().min(1).nullish(), expiresAt: z.coerce.date().nullish() }).parse(req.body)
  const code = b.code.toUpperCase()
  // null = retirer la limite (nombre d'utilisations ou date d'expiration)
  const unset = Object.fromEntries((['maxUses', 'expiresAt'] as const).filter((k) => b[k] === null).map((k) => [k, 1]))
  const set = Object.fromEntries(Object.entries({ ...b, code }).filter(([, v]) => v !== null && v !== undefined))
  res.json(await Discount.findOneAndUpdate({ code }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) }, { upsert: true, returnDocument: 'after' }))
}))
adminRouter.delete('/discounts/:code', ah(async (req, res) => {
  const r = await Discount.deleteOne({ code: req.params.code.toUpperCase() })
  if (!r.deletedCount) throw new HttpError(404, 'Code introuvable.', 'Code not found.')
  res.json({ ok: true })
}))
adminRouter.get('/messages', ah(async (_req, res) => { res.json(await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean()) }))
adminRouter.get('/subscribers', ah(async (_req, res) => { res.json(await Subscriber.find().sort({ createdAt: -1 }).lean()) }))
