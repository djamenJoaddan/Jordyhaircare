import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI est requis'),
  // Nom de la base. Facultatif : sans lui, c'est celui de l'URI (ou « test » si l'URI n'en a pas).
  MONGODB_DB_NAME: z.string().trim().min(1).optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(10).optional(),
  // Compte d'envoi des alertes de commande (facultatif). Le destinataire se règle dans l'admin.
  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().trim().optional(),
})
export const config = schema.parse(process.env)
// Options de connexion MongoDB, communes au serveur et au seed.
export const mongoOptions = config.MONGODB_DB_NAME ? { dbName: config.MONGODB_DB_NAME } : {}
export const corsOrigins = config.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
