// Réglages, photos, annulation automatique et alerte de commande : parties testables sans base de données.
import { beforeAll, describe, expect, it } from 'vitest'

beforeAll(() => {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/unused'
  process.env.JWT_SECRET = 'x'.repeat(40)
})

describe('réglages', () => {
  it('complète un document vide avec les valeurs par défaut', async () => {
    const { settingsSchema } = await import('../src/lib/settings.js')
    const s = settingsSchema.parse({})
    expect(s.shop.name).toBe('JORDY Haircare')
    expect(s.payments.mtn.enabled).toBe(true)
    expect(s.orders.autoCancelHours).toBe(48)
    expect(s.content.legal.conditions).toEqual({ fr: '', en: '' })
  })
  it('garde les réglages fournis et complète le reste', async () => {
    const { settingsSchema } = await import('../src/lib/settings.js')
    const s = settingsSchema.parse({ payments: { orange: { enabled: false } }, contact: { whatsapp: '+237 6 58 00 00 00' } })
    expect(s.payments.orange.enabled).toBe(false)
    expect(s.payments.cod.enabled).toBe(true)
    expect(s.contact.whatsapp).toBe('237658000000')
  })
  it('refuse un e-mail ou un lien invalide', async () => {
    const { settingsSchema } = await import('../src/lib/settings.js')
    expect(settingsSchema.safeParse({ contact: { email: 'pas-un-email' } }).success).toBe(false)
    expect(settingsSchema.safeParse({ contact: { instagram: 'http://insecure.example' } }).success).toBe(false)
    expect(settingsSchema.safeParse({ orders: { autoCancelHours: -1 } }).success).toBe(false)
  })
  it("ne publie jamais l'adresse d'alerte interne", async () => {
    const { settingsSchema, publicSettings } = await import('../src/lib/settings.js')
    const pub = publicSettings(settingsSchema.parse({ orders: { alertEmail: 'boutique@exemple.com' } }))
    expect(JSON.stringify(pub)).not.toContain('boutique@exemple.com')
  })
  it('a des valeurs de départ valides', async () => {
    const { DEFAULT_SETTINGS, settingsSchema } = await import('../src/lib/settings.js')
    expect(settingsSchema.parse(DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS.content.faq.length).toBeGreaterThan(0)
  })
})

describe('photos', () => {
  const png = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString('base64')
  it('accepte une vraie image', async () => {
    const { decodeImage } = await import('../src/lib/images.js')
    expect(decodeImage(png).contentType).toBe('image/png')
  })
  it('refuse un fichier déguisé en image', async () => {
    const { decodeImage } = await import('../src/lib/images.js')
    expect(() => decodeImage('data:image/png;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64'))).toThrow()
    expect(() => decodeImage('data:image/svg+xml;base64,PHN2Zz4=')).toThrow()
  })
  it('refuse une image trop lourde', async () => {
    const { decodeImage, MAX_IMAGE_BYTES } = await import('../src/lib/images.js')
    const big = Buffer.alloc(MAX_IMAGE_BYTES + 10); big.set([0xff, 0xd8, 0xff])
    expect(() => decodeImage('data:image/jpeg;base64,' + big.toString('base64'))).toThrow(/lourde/)
  })
})

describe('annulation automatique', () => {
  it('calcule la date limite, ou rien si désactivée', async () => {
    const { staleCutoff } = await import('../src/lib/jobs.js')
    const now = new Date('2026-12-08T12:00:00Z')
    expect(staleCutoff(now, 48)?.toISOString()).toBe('2026-12-06T12:00:00.000Z')
    expect(staleCutoff(now, 0)).toBeNull()
  })
})

describe('alerte de commande', () => {
  it('résume la commande pour la boutique', async () => {
    const { orderAlertText } = await import('../src/lib/notify.js')
    const { subject, text } = orderAlertText({ number: 'JH-261208-ABCD', total: 8200, customer: { fullName: 'Client Test', phone: '612345678' }, delivery: { method: 'delivery', city: 'Douala', quarter: 'Akwa', address: 'Rue 1' }, payment: { method: 'mtn' }, items: [{ name: 'JORDY Hair Oil', variantLabel: '100 ml', qty: 2, unitPrice: 4000 }] })
    expect(subject).toContain('JH-261208-ABCD')
    expect(text).toContain('2 × JORDY Hair Oil (100 ml)')
    expect(text).toContain('MTN Mobile Money')
    expect(text).toContain('Douala, Akwa, Rue 1')
  })
})

describe('produits (validation admin)', () => {
  it('refuse une adresse (slug) mal formée et des formats en double', async () => {
    const { productPatch } = await import('../src/routes/admin.js')
    expect(productPatch.safeParse({ slug: 'Mon Produit!' }).success).toBe(false)
    expect(productPatch.safeParse({ variants: [{ id: 'a', label: { fr: 'A', en: 'A' }, price: 1, stock: 1 }, { id: 'a', label: { fr: 'B', en: 'B' }, price: 1, stock: 1 }] }).success).toBe(false)
    expect(productPatch.safeParse({ images: ['javascript:alert(1)'] }).success).toBe(false)
    expect(productPatch.safeParse({ slug: 'jordy-hair-mask', category: 'masque' }).success).toBe(true)
  })
})

describe('routes admin protégées', () => {
  let app: import('express').Express
  beforeAll(async () => { app = (await import('../src/app.js')).app })
  const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const http = await import('node:http'); const server = http.createServer(app).listen(0)
    const r = await fetch(`http://127.0.0.1:${(server.address() as { port: number }).port}${path}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
    server.close(); return r.status
  }
  it('refuse les nouvelles routes sans jeton (401)', async () => {
    expect(await call('GET', '/api/admin/settings')).toBe(401)
    expect(await call('PUT', '/api/admin/settings', {})).toBe(401)
    expect(await call('POST', '/api/admin/products', {})).toBe(401)
    expect(await call('DELETE', '/api/admin/products/p1')).toBe(401)
    expect(await call('POST', '/api/admin/products/p1/images', { data: 'x' })).toBe(401)
    expect(await call('DELETE', '/api/admin/discounts/TEST')).toBe(401)
  })
  it("refuse un gros envoi sans jeton avant même de le lire (413)", async () => {
    expect(await call('POST', '/api/admin/products/p1/images', { data: 'x'.repeat(100_000) })).toBe(413)
  })
})
