import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PRICES_ARE_PLACEHOLDERS, type Product } from '../data/products'
import { useProductCatalog } from '../lib/productCatalog'
import { useCart } from '../lib/cart'
import { fcfa } from '../lib/format'
import { useLang } from '../lib/i18n'
import { useSeo } from '../lib/seo'
import ProductImage from '../components/ProductImage'
import ProductCard from '../components/ProductCard'
import { QtyStepper } from '../components/CartDrawer'
import NotFound from './NotFound'

export default function ProductPage() {
  const { slug = '' } = useParams()
  const { products, loading } = useProductCatalog()

  const product = products.find(
    (p) => p.slug === slug && p.published,
  )

  if (!product) {
    if (loading) {
      return (
        <div className="container-x py-10">
          Chargement du produit...
        </div>
      )
    }

    return <NotFound />
  }

  return <Detail key={product.id} product={product} />
}

function Detail({ product }: { product: Product }) {
  const { products } = useProductCatalog()
  const { t, loc } = useLang()
  const nav = useNavigate()
  const { add, setDrawerOpen, lines } = useCart()
  const [vid, setVid] = useState(product.variants[0].id)
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const variant = product.variants.find((v) => v.id === vid)!
  const inCart = lines.find((l) => l.variantId === vid)?.qty ?? 0
  const left = Math.max(0, variant.stock - inCart)
  const price = product.salePrice && product.variants.length === 1 ? product.salePrice : variant.price
  const desc = loc(product.seoDescription)
  const ld = useMemo(() => ({
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, description: desc,
    brand: { '@type': 'Brand', name: 'JORDY Haircare' },
    offers: { '@type': 'Offer', priceCurrency: 'XAF', price: String(price), availability: variant.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
  }), [product, desc, price, variant.stock])
  useSeo(loc(product.seoTitle), desc, ld)
 const related = products.filter(
  (p) => p.published && p.id !== product.id,
)

const n = Math.min(qty, Math.max(left, 1))

const addNow = () => {
  add(product, variant, n)
  setQty(1)
}
  return (
    <div className="container-x py-10">
      <nav aria-label={t('Fil d’Ariane', 'Breadcrumb')} className="mb-6 text-sm"><Link to="/boutique" className="hover:underline">{t('Boutique', 'Shop')}</Link> / <span>{product.name}</span></nav>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="arch aspect-[4/5] overflow-hidden bg-sand"><ProductImage product={product} index={img} /></div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">{product.images.map((_, i) => (
              <button key={i} type="button" onClick={() => setImg(i)} aria-label={`${t('Image', 'Image')} ${i + 1}`} aria-pressed={img === i} className={`h-16 w-14 overflow-hidden rounded-lg border-2 ${img === i ? 'border-forest' : 'border-transparent'}`}><ProductImage product={product} index={i} /></button>
            ))}</div>
          )}
        </div>
        <div>
          <p className="text-sm text-bark/70">{loc(product.categoryLabel)}</p>
          <h1 className="mt-1 text-5xl">{product.name}</h1>
          <p className="mt-4 text-2xl">
            {product.salePrice && product.variants.length === 1 && <span className="mr-3 text-lg text-bark/60 line-through">{fcfa(variant.price)}</span>}{fcfa(price)}
          </p>
          {PRICES_ARE_PLACEHOLDERS && <p role="note" className="mt-2 text-xs text-bark/70">{t('Prix provisoire, à confirmer.', 'Provisional price, to be confirmed.')}</p>}
          <p className="mt-4 leading-7">{loc(product.description)}</p>

          {product.variants.length > 1 && (
            <fieldset className="mt-6"><legend className="label">{t('Format', 'Size')}</legend>
              <div className="flex flex-wrap gap-2">{product.variants.map((v) => (
                <label key={v.id} className={`cursor-pointer rounded-full border px-4 py-2 text-sm ${vid === v.id ? 'border-forest bg-forest text-cream' : 'border-bark/30'} has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-dark`}>
                  <input type="radio" name="variant" className="sr-only" checked={vid === v.id} onChange={() => { setVid(v.id); setQty(1) }} />{loc(v.label)} · {fcfa(v.price)}
                </label>))}</div></fieldset>
          )}
          {product.variants.length === 1 && <p className="mt-3 text-sm text-bark/80">{loc(variant.label)}</p>}
          <p className={`mt-4 text-sm font-medium ${left > 0 ? 'text-forest' : 'text-red-700'}`}>
            {variant.stock === 0 ? t('Épuisé', 'Sold out') : left === 0 ? t('Quantité maximale déjà dans votre panier', 'Maximum quantity already in your cart') : left <= 5 ? t(`Plus que ${left} en stock`, `Only ${left} left in stock`) : t('En stock', 'In stock')}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <QtyStepper qty={n} max={left} onChange={(q) => setQty(Math.max(1, q))} label={product.name} />
            <button type="button" className="btn-primary flex-1" disabled={left === 0} onClick={() => { addNow(); setDrawerOpen(true) }}>{t('Ajouter au panier', 'Add to cart')}</button>
          </div>
          <button type="button" className="btn-outline mt-3 w-full" disabled={left === 0} onClick={() => { addNow(); nav('/commande') }}>{t('Acheter maintenant', 'Buy now')}</button>

          <div className="mt-8 divide-y divide-bark/15 border-y border-bark/15">
            <details open className="py-3"><summary className="cursor-pointer font-medium text-forest">{t('Bienfaits', 'Benefits')}</summary><ul className="mt-2 list-disc pl-5 text-sm leading-6">{product.benefits.map((b, i) => <li key={i}>{loc(b)}</li>)}</ul></details>
            <details className="py-3"><summary className="cursor-pointer font-medium text-forest">{t('Mode d’emploi', 'Directions for use')}</summary><p className="mt-2 text-sm leading-6">{loc(product.directions)}</p></details>
            <details className="py-3"><summary className="cursor-pointer font-medium text-forest">{t('Ingrédients', 'Ingredients')}</summary><p className="mt-2 text-sm leading-6">{loc(product.ingredients)}</p></details>
            <details className="py-3"><summary className="cursor-pointer font-medium text-forest">{t('Types de cheveux', 'Hair types')}</summary><p className="mt-2 text-sm leading-6">{loc(product.hairTypes)}</p></details>
          </div>
        </div>
      </div>

      <section className="mt-16" aria-labelledby="reviews"><h2 id="reviews" className="text-3xl">{t('Avis clients', 'Customer reviews')}</h2>
        <p className="mt-3 rounded-2xl bg-sand p-6 text-sm">{t('Aucun avis pour le moment. Les avis de vos clientes s’afficheront ici dès qu’ils seront collectés.', 'No reviews yet. Customer reviews will appear here once they are collected.')}</p></section>

      <section className="mt-16" aria-labelledby="rel"><h2 id="rel" className="text-3xl">{t('À découvrir aussi', 'You may also like')}</h2>
        <div className="mt-8 grid gap-10 sm:grid-cols-2">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div></section>
    </div>
  )
}
