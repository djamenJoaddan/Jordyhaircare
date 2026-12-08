/**
 * Catalogue des produits JORDY HAIR CARE (bilingue français / anglais).
 *
 * Actuellement, les données sont stockées localement.
 * Le serveur (backend/src/seed.ts) contient les mêmes données : gardez les deux identiques.
 *
 * Les informations marquées « À confirmer par la marque »
 * doivent être remplacées par les informations définitives.
 */
import type { L } from '../lib/i18n'
import { fcfa } from '../lib/format'

export interface Variant {
  id: string
  label: L
  price: number
  stock: number
  /** Nombre d'unités dans le pack, si applicable (non affiché pour l'instant). */
  quantity?: number
}

export interface Product {
  id: string
  slug: string
  name: string
  category: string // huile, the, creme… (libre : réglée dans l'admin)
  categoryLabel: L
  short: L
  description: L
  price: number
  salePrice?: number
  images: string[]
  variants: Variant[]
  benefits: L[]
  ingredients: L
  directions: L
  hairTypes: L
  featured: boolean
  published: boolean
  seoTitle: L
  seoDescription: L
}

/** Les prix ci-dessous sont les prix actuels du catalogue. Passez à true si les prix restent provisoires. */
export const PRICES_ARE_PLACEHOLDERS = false

const tbc = (fr: string, en: string): L => ({ fr: `${fr} À confirmer par la marque.`, en: `${en} To be confirmed by the brand.` })
const TBC = tbc('', '')

export const products: Product[] = [
  // PRODUIT 1 : JORDY HAIR OIL
  {
    id: 'p1',
    slug: 'jordy-hair-oil',
    name: 'JORDY Hair Oil',
    category: 'huile',
    categoryLabel: { fr: 'Huile', en: 'Oil' },
    short: { fr: 'L’huile capillaire signature de la maison JORDY.', en: 'The signature hair oil of the JORDY house.' },
    description: {
      fr: 'Découvrez JORDY Hair Oil, une huile capillaire disponible en deux formats : 60 ml et 100 ml. Choisissez le format qui correspond à vos besoins.',
      en: 'Discover JORDY Hair Oil, a hair oil available in two sizes: 60 ml and 100 ml. Choose the size that suits your needs.',
    },
    // Prix de base : format 60 ml
    price: 2500,
    images: [],
    // Chaque format possède son propre prix et son propre stock.
    variants: [
      { id: 'p1-60ml', label: { fr: '60 ml', en: '60 ml' }, price: 2500, stock: 20 },
      { id: 'p1-100ml', label: { fr: '100 ml', en: '100 ml' }, price: 4000, stock: 20 },
    ],
    benefits: [
      { fr: 'Soin des cheveux et du cuir chevelu', en: 'Care for hair and scalp' },
      { fr: 'Un produit à intégrer dans votre routine capillaire', en: 'A product to add to your hair care routine' },
      tbc('Autres bénéfices :', 'Other benefits:'),
    ],
    ingredients: tbc('Liste des ingrédients :', 'Ingredient list:'),
    directions: tbc('Mode d’application :', 'How to apply:'),
    hairTypes: TBC,
    featured: true,
    published: true,
    seoTitle: { fr: 'JORDY Hair Oil | Huile capillaire', en: 'JORDY Hair Oil | Hair oil' },
    seoDescription: {
      fr: 'Découvrez JORDY Hair Oil en formats 60 ml et 100 ml. Consultez les prix et commandez votre huile capillaire.',
      en: 'Discover JORDY Hair Oil in 60 ml and 100 ml sizes. See the prices and order your hair oil.',
    },
  },

  // PRODUIT 2 : JORDY HAIR TEA
  {
    id: 'p2',
    slug: 'jordy-hair-tea',
    name: 'JORDY Hair Tea',
    category: 'the',
    categoryLabel: { fr: 'Thé capillaire', en: 'Hair tea' },
    short: { fr: 'Un soin capillaire à préparer pour une utilisation externe.', en: 'A hair treatment to prepare, for external use.' },
    description: {
      fr: 'Découvrez JORDY Hair Tea, un soin capillaire destiné à un usage externe. Les ingrédients, la préparation et les instructions d’application seront précisés par la marque. Ce produit n’est pas destiné à être bu.',
      en: 'Discover JORDY Hair Tea, a hair treatment for external use. The ingredients, preparation and application instructions will be specified by the brand. This product is not meant to be drunk.',
    },
    price: 3500,
    images: [],
    variants: [{ id: 'p2-std', label: { fr: 'Format standard', en: 'Standard size' }, quantity: 3, price: 3500, stock: 20 }],
    benefits: [
      { fr: 'Soin capillaire à usage externe', en: 'External-use hair treatment' },
      { fr: 'Préparation avant application selon les instructions du fabricant', en: 'Prepared before application according to the manufacturer’s instructions' },
      tbc('Autres bénéfices :', 'Other benefits:'),
    ],
    ingredients: tbc('Liste des ingrédients :', 'Ingredient list:'),
    directions: tbc('Préparation et application :', 'Preparation and application:'),
    hairTypes: TBC,
    featured: true,
    published: true,
    seoTitle: { fr: 'JORDY Hair Tea | Thé capillaire', en: 'JORDY Hair Tea | Hair tea' },
    seoDescription: {
      fr: 'Découvrez JORDY Hair Tea, le soin capillaire à usage externe de JORDY HAIR CARE.',
      en: 'Discover JORDY Hair Tea, the external-use hair treatment from JORDY HAIR CARE.',
    },
  },

  // PRODUIT 3 : JORDY HAIR CREAM
  {
    id: 'p3',
    slug: 'jordy-hair-cream',
    name: 'JORDY Hair Cream',
    category: 'creme',
    categoryLabel: { fr: 'Crème capillaire', en: 'Hair cream' },
    short: { fr: 'La crème capillaire de la gamme JORDY.', en: 'The hair cream of the JORDY range.' },
    description: {
      fr: 'Découvrez JORDY Hair Cream, un produit de la gamme JORDY HAIR CARE conçu pour compléter votre routine capillaire. Les ingrédients, la texture et les instructions d’utilisation seront précisés par la marque.',
      en: 'Discover JORDY Hair Cream, a product from the JORDY HAIR CARE range designed to complete your hair care routine. The ingredients, texture and directions for use will be specified by the brand.',
    },
    price: 3000,
    images: [],
    variants: [{ id: 'p3-std', label: { fr: 'Format standard', en: 'Standard size' }, price: 3000, stock: 20 }],
    benefits: [
      { fr: 'Un produit pour compléter votre routine capillaire', en: 'A product to complete your hair care routine' },
      tbc('Texture :', 'Texture:'),
      tbc('Autres bénéfices :', 'Other benefits:'),
    ],
    ingredients: tbc('Liste des ingrédients :', 'Ingredient list:'),
    directions: tbc('Mode d’application :', 'How to apply:'),
    hairTypes: TBC,
    featured: true,
    published: true,
    seoTitle: { fr: 'JORDY Hair Cream | Crème capillaire', en: 'JORDY Hair Cream | Hair cream' },
    seoDescription: {
      fr: 'Découvrez JORDY Hair Cream, la crème capillaire de JORDY HAIR CARE.',
      en: 'Discover JORDY Hair Cream, the hair cream from JORDY HAIR CARE.',
    },
  },
]

/** Retourne un produit publié à partir de son slug. */
export const getProduct = (slug: string): Product | undefined => products.find((p) => p.slug === slug && p.published)

/** Retourne uniquement les produits publiés. */
export const publishedProducts = (): Product[] => products.filter((p) => p.published)

/** Retourne les produits mis en avant sur la page d'accueil. */
export const featuredProducts = (): Product[] => publishedProducts().filter((p) => p.featured)

/** Retourne les variantes disponibles d'un produit. */
export const availableVariants = (product: Product): Variant[] => product.variants.filter((v) => v.stock > 0)

/** Recherche une variante à partir de son identifiant. */
export const getVariant = (product: Product, variantId: string): Variant | undefined => product.variants.find((v) => v.id === variantId)

/** Prix à afficher : pour plusieurs formats, le prix du format le moins cher. */
export const getProductPrice = (product: Product): number =>
  product.variants.length === 0 ? (product.salePrice ?? product.price) : Math.min(...product.variants.map((v) => v.price))
export const minPrice = getProductPrice

/** Formate un prix en francs CFA. Exemple : 2500 -> 2 500 FCFA */
export const formatPrice = fcfa
