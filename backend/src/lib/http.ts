import type { NextFunction, Request, RequestHandler, Response } from 'express'
import jwt from 'jsonwebtoken'
import { ZodError } from 'zod'
import { config } from '../config'
import { User } from '../models'
import { HttpError } from './orders'

const en = (req: Request) => req.headers['x-lang'] === 'en'
export const ah = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler => (req, res, next) => { fn(req, res).catch(next) }

// L'autorisation est vérifiée côté serveur : le jeton ET le rôle en base.
export const requireAdmin: RequestHandler = async (req, res, next) => {
  try {
    const h = req.headers.authorization
    if (!h?.startsWith('Bearer ')) return void res.status(401).json({ error: en(req) ? 'Authentication required.' : 'Authentification requise.' })
    const payload = jwt.verify(h.slice(7), config.JWT_SECRET) as { sub: string }
    const user = await User.findById(payload.sub)
    if (!user || user.role !== 'admin') return void res.status(403).json({ error: en(req) ? 'Access denied.' : 'Accès refusé.' })
    next()
  } catch { res.status(401).json({ error: en(req) ? 'Invalid or expired session.' : 'Session invalide ou expirée.' }) }
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) return void res.status(400).json({ error: en(req) ? 'Invalid data.' : 'Données invalides.', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) })
  if (err instanceof HttpError) return void res.status(err.status).json({ error: en(req) && err.messageEn ? err.messageEn : err.message })
  // Erreurs de lecture du corps (trop gros, JSON mal formé) : erreur du client, pas du serveur.
  const status = (err as { status?: number })?.status
  if (status === 413) return void res.status(413).json({ error: en(req) ? 'Request too large.' : 'Requête trop volumineuse.' })
  if (status === 400) return void res.status(400).json({ error: en(req) ? 'Invalid data.' : 'Données invalides.' })
  console.error(err)
  res.status(500).json({ error: en(req) ? 'Internal server error.' : 'Erreur interne du serveur.' })
}
