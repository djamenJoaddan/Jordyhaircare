import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import type { Product } from '../data/products'
import { useCart } from '../lib/cart'
import { fcfa } from '../lib/format'
import { useLang } from '../lib/i18n'
import ProductImage from './ProductImage'

export default function QuickView({ product, onClose }: { product: Product; onClose: () => void }) {
  const { add, setDrawerOpen } = useCart()
  const { t, loc } = useLang()
  const [vid, setVid] = useState(product.variants[0].id)
  const variant = product.variants.find((v) => v.id === vid)!
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bark/60 p-4" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${t('Aperçu de', 'Preview of')} ${product.name}`}
        className="grid max-h-[90vh] w-full max-w-3xl gap-6 overflow-auto rounded-2xl bg-cream p-6 sm:grid-cols-2" onClick={(e) => e.stopPropagation()}>
        <div className="arch aspect-[4/5] overflow-hidden"><ProductImage product={product} /></div>
        <div className="flex flex-col">
          <button type="button" onClick={onClose} aria-label={t('Fermer', 'Close')} className="ml-auto rounded-full p-1 hover:bg-sand"><X /></button>
          <h2 className="text-3xl">{product.name}</h2>
          <p className="mt-2 text-lg font-medium">{fcfa(variant.price)}</p>
          <p className="mt-3 text-sm leading-6">{loc(product.short)}</p>
          {product.variants.length > 1 && (
            <select aria-label={t('Format', 'Size')} className="field mt-4" value={vid} onChange={(e) => setVid(e.target.value)}>
              {product.variants.map((v) => <option key={v.id} value={v.id}>{loc(v.label)} · {fcfa(v.price)}</option>)}
            </select>
          )}
          <div className="mt-auto flex flex-col gap-2 pt-6">
            <button type="button" className="btn-primary" disabled={variant.stock === 0}
              onClick={() => { add(product, variant); onClose(); setDrawerOpen(true) }}>
              {variant.stock === 0 ? t('Épuisé', 'Sold out') : t('Ajouter au panier', 'Add to cart')}
            </button>
            <Link to={`/produit/${product.slug}`} onClick={onClose} className="btn-outline">{t('Voir la fiche complète', 'View full details')}</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
