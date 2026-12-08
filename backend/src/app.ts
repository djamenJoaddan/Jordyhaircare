import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { corsOrigins } from './config'
import { adminRouter } from './routes/admin'
import { publicRouter } from './routes/public'
import { errorHandler } from './lib/http'

export const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1) // derrière le proxy de l'hébergeur
app.use(helmet())
app.use(cors({ origin: corsOrigins, methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization', 'X-Lang'] }))
// Taille maximale des requêtes : 50 Ko partout, sauf l'envoi de photos et les réglages (pages légales longues).
// Ces deux routes sont réservées à l'admin : la grande taille n'est acceptée qu'avec un jeton (vérifié ensuite par requireAdmin).
const json = { small: express.json({ limit: '50kb' }), settings: express.json({ limit: '400kb' }), image: express.json({ limit: '2mb' }) }
app.use((req, res, next) => {
  if (!req.headers.authorization?.startsWith('Bearer ')) return json.small(req, res, next)
  if (req.method === 'POST' && /^\/api\/admin\/products\/[^/]+\/images$/.test(req.path)) return json.image(req, res, next)
  if (req.method === 'PUT' && req.path === '/api/admin/settings') return json.settings(req, res, next)
  return json.small(req, res, next)
})
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }))
app.use('/api', publicRouter)
app.use('/api/admin', adminRouter)
app.use((req, res) => { res.status(404).json({ error: req.headers['x-lang'] === 'en' ? 'Route not found.' : 'Route introuvable.' }) })
app.use(errorHandler)
