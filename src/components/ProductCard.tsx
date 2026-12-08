import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { minPrice, type Product } from '../data/products'
import { fcfa } from '../lib/format'
import { useLang } from '../lib/i18n'
import ProductImage from './ProductImage'

export default function ProductCard({ product, onQuickView }: { product: Product; onQuickView?: (p: Product) => void }) {
  const { t, loc } = useLang()
  const inStock = product.variants.some((v) => v.stock > 0)
  const from = product.variants.length > 1 && new Set(product.variants.map((v) => v.price)).size > 1
  const price = product.salePrice ?? minPrice(product)
  return (
    <article className="group flex flex-col">
      <div className="relative">
        <Link to={`/produit/${product.slug}`} className="arch block aspect-[4/5] overflow-hidden bg-sand" aria-label={product.name}>
          <ProductImage product={product} />
        </Link>
        {product.salePrice && <span className="absolute left-3 top-3 rounded-full bg-gold-dark px-3 py-1 text-xs font-medium text-white">{t('Promo', 'Sale')}</span>}
        {!inStock && <span className="absolute left-3 top-3 rounded-full bg-bark px-3 py-1 text-xs font-medium text-white">{t('Épuisé', 'Sold out')}</span>}
        {onQuickView && (
          <button type="button" onClick={() => onQuickView(product)} aria-label={`${t('Aperçu rapide de', 'Quick view of')} ${product.name}`}
            className="absolute bottom-3 right-3 rounded-full bg-cream p-2.5 text-forest shadow hover:bg-forest hover:text-cream">
            <Eye size={18} />
          </button>
        )}
      </div>
      <div className="mt-4 text-center">
        <p className="text-xs text-bark/70">{loc(product.categoryLabel)}</p>
        <h3 className="mt-1 text-2xl"><Link to={`/produit/${product.slug}`} className="hover:text-gold-dark">{product.name}</Link></h3>
        <p className="mt-1 text-sm">
          {product.salePrice && <span className="mr-2 text-bark/60 line-through">{fcfa(product.price)}</span>}
          {from && <span>{t("À partir de", "From")}{" "}</span>}
          <span className="font-medium">{fcfa(price)}</span>
        </p>
      </div>
    </article>
  )
}
