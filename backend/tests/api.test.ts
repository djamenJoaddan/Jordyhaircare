// Tests des protections qui ne nécessitent pas de base de données.
import { beforeAll, describe, expect, it } from 'vitest'
import type { Express } from 'express'

let app: Express
beforeAll(async () => {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/unused'
  process.env.JWT_SECRET = 'x'.repeat(40)
  process.env.CORS_ORIGINS = 'http://localhost:5173'
  app = (await import('../src/app.js')).app
})
const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const http = await import('node:http')
  const server = http.createServer(app).listen(0)
  const port = (server.address() as { port: number }).port
  const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined })
  const json = await r.json().catch(() => null)
  server.close()
  return { status: r.status, json }
}

describe('API sans base de données', () => {
  it('health', async () => { expect((await call('GET', '/api/health')).status).toBe(200) })
  it('refuse une commande invalide (400)', async () => { expect((await call('POST', '/api/orders', { items: [] })).status).toBe(400) })
  it('refuse un téléphone non camerounais', async () => {
    const r = await call('POST', '/api/orders', { items: [{ productId: 'p1', variantId: 'p1-std', qty: 1 }], customer: { fullName: 'Test Client', phone: '12345' }, delivery: { method: 'pickup', city: 'Douala' }, payment: { method: 'cod' } })
    expect(r.status).toBe(400)
  })
  it('exige un quartier et une adresse pour la livraison', async () => {
    const r = await call('POST', '/api/orders', { items: [{ productId: 'p1', variantId: 'p1-std', qty: 1 }], customer: { fullName: 'Test Client', phone: '677123456' }, delivery: { method: 'delivery', city: 'Douala' }, payment: { method: 'cod' } })
    expect(r.status).toBe(400)
  })
  it('protège les routes admin (401 sans jeton)', async () => {
    for (const p of ['/api/admin/orders', '/api/admin/stats', '/api/admin/products']) expect((await call('GET', p)).status).toBe(401)
  })
  it('rejette un faux jeton admin', async () => { expect((await call('GET', '/api/admin/orders', undefined, { authorization: 'Bearer faux.jeton.ici' })).status).toBe(401) })
  it('envoie des en-têtes de sécurité', async () => {
    const http = await import('node:http'); const s = http.createServer(app).listen(0)
    const r = await fetch(`http://127.0.0.1:${(s.address() as { port: number }).port}/api/health`); s.close()
    expect(r.headers.get('x-content-type-options')).toBe('nosniff'); expect(r.headers.get('x-powered-by')).toBeNull()
  })
  it('répond dans la langue demandée (X-Lang)', async () => {
    const fr = await call('POST', '/api/orders', { items: [] })
    const en = await call('POST', '/api/orders', { items: [] }, { 'x-lang': 'en' })
    expect(fr.json.error).toBe('Données invalides.'); expect(en.json.error).toBe('Invalid data.')
    expect((await call('GET', '/api/admin/stats', undefined, { 'x-lang': 'en' })).json.error).toBe('Authentication required.')
  })
  it('404 JSON pour une route inconnue', async () => { expect((await call('GET', '/api/nope')).status).toBe(404) })
})
