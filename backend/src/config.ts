import 'dotenv/config'
import dns from 'node:dns'
import { z } from 'zod'
import { weakSecretReason } from './lib/security'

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
  // Serveurs DNS à utiliser (facultatif), ex. « 1.1.1.1,8.8.8.8 » : contourne un DNS qui n'arrive pas à résoudre mongodb+srv://.
  DNS_SERVERS: z.string().trim().optional(),
})
export const config = schema.parse(process.env)
// En production, refuser de démarrer avec un secret d'exemple : n'importe qui pourrait fabriquer un jeton admin.
const secretIssue = weakSecretReason(config.JWT_SECRET)
if (secretIssue && config.NODE_ENV === 'production') throw new Error(`${secretIssue}. Générez-en un : node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
if (secretIssue) console.warn(`Attention : ${secretIssue} (refusé en production).`)
export const dnsServers = (config.DNS_SERVERS ?? '').split(',').map((s) => s.trim()).filter(Boolean)
if (dnsServers.length) dns.setServers(dnsServers)
// Options de connexion MongoDB, communes au serveur et au seed.
export const mongoOptions = config.MONGODB_DB_NAME ? { dbName: config.MONGODB_DB_NAME } : {}
export const corsOrigins = config.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
