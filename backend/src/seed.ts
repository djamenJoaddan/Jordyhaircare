// Données de départ. Les prix et stocks sont PROVISOIRES : modifiez-les via l'API admin.
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { config, mongoOptions } from './config'
import { DeliveryZone, Discount, Product, Setting, User } from './models'
import { DEFAULT_SETTINGS } from './lib/settings'
import { weakPasswordReason } from './lib/security'

// « npm run seed -- --reset-admin-password » : remplace le mot de passe d'un compte admin existant par celui de .env.
const RESET = process.argv.includes('--reset-admin-password')

const tbc = (fr: string, en: string) => ({ fr: `${fr} À confirmer par la marque.`, en: `${en} To be confirmed by the brand.` })
const TBC = tbc('', '')
const base = { images: [], featured: true, published: true, hairTypes: TBC }
// Gardez ces données identiques à frontend/src/data/products.ts
const products = [
  { ...base, id: 'p1', slug: 'jordy-hair-oil', name: 'JORDY Hair Oil', category: 'huile', categoryLabel: { fr: 'Huile', en: 'Oil' }, short: { fr: 'L’huile capillaire signature de la maison JORDY.', en: 'The signature hair oil of the JORDY house.' },
    description: { fr: 'Découvrez JORDY Hair Oil, une huile capillaire disponible en deux formats : 60 ml et 100 ml. Choisissez le format qui correspond à vos besoins.', en: 'Discover JORDY Hair Oil, a hair oil available in two sizes: 60 ml and 100 ml. Choose the size that suits your needs.' }, price: 2500,
    variants: [{ id: 'p1-60ml', label: { fr: '60 ml', en: '60 ml' }, price: 2500, stock: 20 }, { id: 'p1-100ml', label: { fr: '100 ml', en: '100 ml' }, price: 4000, stock: 20 }],
    benefits: [{ fr: 'Soin des cheveux et du cuir chevelu', en: 'Care for hair and scalp' }, { fr: 'Un produit à intégrer dans votre routine capillaire', en: 'A product to add to your hair care routine' }, tbc('Autres bénéfices :', 'Other benefits:')],
    ingredients: tbc('Liste des ingrédients :', 'Ingredient list:'), directions: tbc('Mode d’application :', 'How to apply:'),
    seoTitle: { fr: 'JORDY Hair Oil | Huile capillaire', en: 'JORDY Hair Oil | Hair oil' }, seoDescription: { fr: 'Découvrez JORDY Hair Oil en formats 60 ml et 100 ml. Consultez les prix et commandez votre huile capillaire.', en: 'Discover JORDY Hair Oil in 60 ml and 100 ml sizes. See the prices and order your hair oil.' } },
  { ...base, id: 'p2', slug: 'jordy-hair-tea', name: 'JORDY Hair Tea', category: 'the', categoryLabel: { fr: 'Thé capillaire', en: 'Hair tea' }, short: { fr: 'Un soin capillaire à préparer pour une utilisation externe.', en: 'A hair treatment to prepare, for external use.' },
    description: { fr: 'Découvrez JORDY Hair Tea, un soin capillaire destiné à un usage externe. Les ingrédients, la préparation et les instructions d’application seront précisés par la marque. Ce produit n’est pas destiné à être bu.', en: 'Discover JORDY Hair Tea, a hair treatment for external use. The ingredients, preparation and application instructions will be specified by the brand. This product is not meant to be drunk.' }, price: 3500,
    variants: [{ id: 'p2-std', label: { fr: 'Format standard', en: 'Standard size' }, quantity: 3, price: 3500, stock: 20 }],
    benefits: [{ fr: 'Soin capillaire à usage externe', en: 'External-use hair treatment' }, { fr: 'Préparation avant application selon les instructions du fabricant', en: 'Prepared before application according to the manufacturer’s instructions' }, tbc('Autres bénéfices :', 'Other benefits:')],
    ingredients: tbc('Liste des ingrédients :', 'Ingredient list:'), directions: tbc('Préparation et application :', 'Preparation and application:'),
    seoTitle: { fr: 'JORDY Hair Tea | Thé capillaire', en: 'JORDY Hair Tea | Hair tea' }, seoDescription: { fr: 'Découvrez JORDY Hair Tea, le soin capillaire à usage externe de JORDY HAIR CARE.', en: 'Discover JORDY Hair Tea, the external-use hair treatment from JORDY HAIR CARE.' } },
  { ...base, id: 'p3', slug: 'jordy-hair-cream', name: 'JORDY Hair Cream', category: 'creme', categoryLabel: { fr: 'Crème capillaire', en: 'Hair cream' }, short: { fr: 'La crème capillaire de la gamme JORDY.', en: 'The hair cream of the JORDY range.' },
    description: { fr: 'Découvrez JORDY Hair Cream, un produit de la gamme JORDY HAIR CARE conçu pour compléter votre routine capillaire. Les ingrédients, la texture et les instructions d’utilisation seront précisés par la marque.', en: 'Discover JORDY Hair Cream, a product from the JORDY HAIR CARE range designed to complete your hair care routine. The ingredients, texture and directions for use will be specified by the brand.' }, price: 3000,
    variants: [{ id: 'p3-std', label: { fr: 'Format standard', en: 'Standard size' }, price: 3000, stock: 20 }],
    benefits: [{ fr: 'Un produit pour compléter votre routine capillaire', en: 'A product to complete your hair care routine' }, tbc('Texture :', 'Texture:'), tbc('Autres bénéfices :', 'Other benefits:')],
    ingredients: tbc('Liste des ingrédients :', 'Ingredient list:'), directions: tbc('Mode d’application :', 'How to apply:'),
    seoTitle: { fr: 'JORDY Hair Cream | Crème capillaire', en: 'JORDY Hair Cream | Hair cream' }, seoDescription: { fr: 'Découvrez JORDY Hair Cream, la crème capillaire de JORDY HAIR CARE.', en: 'Discover JORDY Hair Cream, the hair cream from JORDY HAIR CARE.' } },
]

async function main() {
  if (config.ADMIN_PASSWORD) {
    const weak = weakPasswordReason(config.ADMIN_PASSWORD, config.ADMIN_EMAIL)
    if (weak) throw new Error(`ADMIN_PASSWORD trop faible : ${weak}. Choisissez-en un autre dans .env (rien n'a été modifié).`)
  }
  await mongoose.connect(config.MONGODB_URI, mongoOptions)
  // Par défaut, ne réécrase pas vos modifications. Avec --reset-products, remplace le catalogue par les valeurs ci-dessus
  // (à utiliser une fois si une ancienne version du catalogue est déjà en base).
  const reset = process.argv.includes('--reset-products')
  if (reset) await Product.deleteMany({ id: { $in: products.map((p) => p.id) } })
  for (const p of products) await Product.updateOne({ id: p.id }, { $setOnInsert: p }, { upsert: true })
  for (const z of [{ city: 'Douala', fee: 1000 }, { city: 'Autre ville du Cameroun', fee: 2500 }]) await DeliveryZone.updateOne({ city: z.city }, { $setOnInsert: z }, { upsert: true })
  // Réglages de départ, sans écraser ceux déjà modifiés dans l'admin.
  await Setting.updateOne({ key: 'site' }, { $setOnInsert: { key: 'site', data: DEFAULT_SETTINGS } }, { upsert: true })
  await Discount.updateOne({ code: 'BIENVENUE10' }, { $setOnInsert: { code: 'BIENVENUE10', percent: 10 } }, { upsert: true })
  if (config.ADMIN_EMAIL && config.ADMIN_PASSWORD) {
    const email = config.ADMIN_EMAIL.toLowerCase()
    const hash = await bcrypt.hash(config.ADMIN_PASSWORD, 12)
    if (RESET) {
      const r = await User.updateOne({ email }, { $set: { passwordHash: hash } })
      console.log(r.matchedCount ? `Mot de passe admin remplacé : ${email}` : `Aucun compte admin ${email} : rien à remplacer.`)
    } else {
      const r = await User.updateOne({ email }, { $setOnInsert: { email, passwordHash: hash, role: 'admin' } }, { upsert: true })
      console.log(r.upsertedCount ? `Compte admin créé : ${email}` : `Compte admin déjà présent : ${email} (mot de passe inchangé ; pour le remplacer : npm run seed -- --reset-admin-password)`)
    }
  } else console.log('ADMIN_EMAIL / ADMIN_PASSWORD absents : aucun compte admin créé.')
  console.log('Seed terminé.')
  await mongoose.disconnect()
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1) })
