// Réglages de la boutique, modifiables depuis l'admin. Un seul document en base (clé « site »).
// Le schéma fournit des valeurs par défaut : un réglage absent en base reprend sa valeur par défaut.
import { z } from 'zod'
import { Setting } from '../models'

const text = (max: number) => z.string().trim().max(max).default('')
const L = (max = 300) => z.object({ fr: text(max), en: text(max) }).default({ fr: '', en: '' })
const url = z.string().trim().max(300).refine((v) => v === '' || /^https:\/\//.test(v), 'Adresse https:// attendue').default('')
// Numéro de téléphone : chiffres uniquement (indicatif compris), ou vide.
const phoneDigits = z.string().trim().max(20).transform((v) => v.replace(/\D/g, '')).default('')

export const settingsSchema = z.object({
  shop: z.object({
    name: z.string().trim().min(1).max(60).default('JORDY Haircare'),
    tagline: L(120),
    announcement: L(160),
  }).prefault({}),
  contact: z.object({
    whatsapp: phoneDigits,
    email: z.string().trim().max(120).refine((v) => v === '' || z.string().email().safeParse(v).success, 'E-mail invalide').default(''),
    instagram: url, facebook: url, tiktok: url,
  }).prefault({}),
  pickup: z.object({
    enabled: z.boolean().default(true),
    label: L(80),
    details: L(400), // adresse et horaires du point de retrait
  }).prefault({}),
  payments: z.object({
    cod: z.object({ enabled: z.boolean().default(true) }).prefault({}),
    mtn: z.object({ enabled: z.boolean().default(true), number: phoneDigits, name: text(80) }).prefault({}),
    orange: z.object({ enabled: z.boolean().default(true), number: phoneDigits, name: text(80) }).prefault({}),
  }).prefault({}),
  content: z.object({
    heroTitle: L(120), heroText: L(400), vision: L(1500),
    about: z.object({ story: L(5000), mission: L(2000), vision: L(2000), values: L(2000) }).prefault({}),
    faq: z.array(z.object({ q: L(200), a: L(2000) })).max(40).default([]),
    legal: z.object({ conditions: L(20000), confidentialite: L(20000), livraison: L(20000), retours: L(20000) }).prefault({}),
  }).prefault({}),
  orders: z.object({
    // Commandes « en attente » non confirmées annulées automatiquement après ce délai (0 = jamais). Le stock est rendu.
    autoCancelHours: z.number().int().min(0).max(24 * 30).default(48),
    // Adresse qui reçoit une alerte à chaque nouvelle commande (vide = aucune). Jamais exposée au public.
    alertEmail: z.string().trim().max(120).refine((v) => v === '' || z.string().email().safeParse(v).success, 'E-mail invalide').default(''),
  }).prefault({}),
})
export type Settings = z.infer<typeof settingsSchema>
export const settingsInput = settingsSchema // même validation pour l'enregistrement depuis l'admin

// Valeurs de départ (reprises du site actuel). Utilisées par le seed et quand la base est vide.
export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({
  shop: {
    tagline: { fr: 'Créé par la nature et béni par Dieu', en: 'Created by nature and blessed by God' },
    announcement: { fr: 'Livraison à Douala · Paiement à la livraison ou Mobile Money', en: 'Delivery in Douala · Pay on delivery or by Mobile Money' },
  },
  pickup: { label: { fr: 'Retrait gratuit', en: 'Free pickup' } },
  content: {
    heroTitle: { fr: 'Des soins capillaires nés de la nature.', en: 'Hair care born from nature.' },
    heroText: { fr: 'Une huile, un thé capillaire et une crème : la gamme JORDY Haircare, livrée chez vous à Douala.', en: 'An oil, a hair tea and a cream: the JORDY Haircare range, delivered to you in Douala.' },
    faq: [
      { q: { fr: 'Le JORDY Hair Tea se boit-il ?', en: 'Is JORDY Hair Tea drinkable?' }, a: { fr: 'Non. C’est un soin capillaire à usage externe, à appliquer sur les cheveux.', en: 'No. It is an external-use hair treatment, to be applied to the hair.' } },
      { q: { fr: 'Comment passer commande ?', en: 'How do I place an order?' }, a: { fr: 'Ajoutez vos produits au panier, renseignez vos coordonnées de livraison et choisissez votre moyen de paiement.', en: 'Add your products to the cart, enter your delivery details and choose your payment method.' } },
      { q: { fr: 'Quels moyens de paiement ?', en: 'Which payment methods do you accept?' }, a: { fr: 'Paiement à la livraison, MTN Mobile Money et Orange Money.', en: 'Cash on delivery, MTN Mobile Money and Orange Money.' } },
      { q: { fr: 'Comment suivre ma commande ?', en: 'How do I track my order?' }, a: { fr: 'Contactez-nous sur WhatsApp avec votre numéro de commande.', en: 'Contact us on WhatsApp with your order number.' } },
    ],
  },
})

export async function getSettings(): Promise<Settings> {
  const doc = await Setting.findOne({ key: 'site' }).lean()
  // Toujours repasser par le schéma : un champ ajouté plus tard reçoit sa valeur par défaut.
  return doc ? settingsSchema.parse(doc.data ?? {}) : DEFAULT_SETTINGS
}

export async function saveSettings(input: unknown): Promise<Settings> {
  const data = settingsInput.parse(input)
  await Setting.updateOne({ key: 'site' }, { $set: { data } }, { upsert: true })
  return data
}

// Ce que le site public peut voir : tout sauf l'adresse d'alerte interne.
export function publicSettings(s: Settings) {
  const { orders, ...rest } = s
  return { ...rest, orders: { autoCancelHours: orders.autoCancelHours } }
}
