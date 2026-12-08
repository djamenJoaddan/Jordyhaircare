import { Schema, model, type InferSchemaType } from 'mongoose'

const l = { fr: String, en: String }
const variantSchema = new Schema({ id: { type: String, required: true }, label: l, price: { type: Number, min: 0, required: true }, stock: { type: Number, min: 0, default: 0 }, quantity: Number }, { _id: false })

const productSchema = new Schema({
  id: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  // Catégorie libre (ex. huile, the, creme, shampoing), choisie dans l'admin.
  category: { type: String, required: true, trim: true, lowercase: true },
  categoryLabel: l, short: l, description: l,
  price: { type: Number, min: 0, required: true },
  salePrice: { type: Number, min: 0 },
  images: [String],
  variants: [variantSchema],
  benefits: [{ _id: false, fr: String, en: String }], ingredients: l, directions: l, hairTypes: l,
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: false },
  seoTitle: l, seoDescription: l,
}, { timestamps: true })
productSchema.index({ published: 1, featured: -1 })
export const Product = model('Product', productSchema)

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'cancelled', 'refunded'] as const

const orderSchema = new Schema({
  number: { type: String, required: true, unique: true },
  items: [{ _id: false, productId: String, variantId: String, name: String, variantLabel: String, unitPrice: Number, qty: Number }],
  customer: { fullName: String, email: String, phone: { type: String, index: true } },
  delivery: { method: { type: String, enum: ['delivery', 'pickup'] }, city: String, quarter: String, address: String, notes: String },
  payment: {
    method: { type: String, enum: ['cod', 'mtn', 'orange'], required: true },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
    reference: String, // référence de transaction fournie par la cliente, à vérifier par l'admin
  },
  subtotal: Number, discountCode: String, discount: Number, deliveryFee: Number, total: Number,
  status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
}, { timestamps: true })
orderSchema.index({ createdAt: -1 })
orderSchema.index({ status: 1, createdAt: -1 })
export const Order = model('Order', orderSchema)

const discountSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  percent: { type: Number, min: 1, max: 100, required: true },
  active: { type: Boolean, default: true },
  expiresAt: Date, maxUses: Number, uses: { type: Number, default: 0 },
})
export const Discount = model('Discount', discountSchema)

const zoneSchema = new Schema({ city: { type: String, required: true, unique: true }, fee: { type: Number, min: 0, required: true }, active: { type: Boolean, default: true } })
export const DeliveryZone = model('DeliveryZone', zoneSchema)

export const ContactMessage = model('ContactMessage', new Schema({ name: String, email: String, phone: String, message: String, handled: { type: Boolean, default: false } }, { timestamps: true }))
export const Subscriber = model('Subscriber', new Schema({ email: { type: String, required: true, unique: true, lowercase: true } }, { timestamps: true }))
export const User = model('User', new Schema({ email: { type: String, required: true, unique: true, lowercase: true }, passwordHash: { type: String, required: true }, role: { type: String, enum: ['admin', 'customer'], default: 'customer' } }, { timestamps: true }))

// Réglages de la boutique (un seul document, clé « site ») : voir lib/settings.ts.
export const Setting = model('Setting', new Schema({ key: { type: String, required: true, unique: true }, data: Schema.Types.Mixed }, { timestamps: true }))

// Photos des produits, stockées en base (réduites côté navigateur avant l'envoi).
export const ProductImage = model('ProductImage', new Schema({ productId: { type: String, index: true }, contentType: { type: String, required: true }, data: { type: Buffer, required: true }, size: Number }, { timestamps: true }))

export type ProductDoc = InferSchemaType<typeof productSchema>
