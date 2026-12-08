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
app.use(cors({ origin: corsOrigins, methods: ['GET', 'POST', 'PATCH', 'PUT'], allowedHeaders: ['Content-Type', 'Authorization', 'X-Lang'] }))
app.use(express.json({ limit: '50kb' }))
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }))
app.use('/api', publicRouter)
app.use('/api/admin', adminRouter)
app.use((req, res) => { res.status(404).json({ error: req.headers['x-lang'] === 'en' ? 'Route not found.' : 'Route introuvable.' }) })
app.use(errorHandler)
