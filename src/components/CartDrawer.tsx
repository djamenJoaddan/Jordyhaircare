import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import { useCart } from '../lib/cart'
import { fcfa } from '../lib/format'
import { useLang } from '../lib/i18n'
import ProductImage from './ProductImage'

export function QtyStepper({ qty, max, onChange, label }: { qty: number; max: number; onChange: (n: number) => void; label: string }) {
  const { t } = useLang()
  return (
    <div className="inline-flex items-center rounded-full border border-bark/25 bg-white" role="group" aria-label={`${t('Quantité', 'Quantity')} : ${label}`}>
      <button type="button" aria-label={t('Diminuer la quantité', 'Decrease quantity')} className="p-2 hover:text-gold-dark" onClick={() => onChange(qty - 1)}><Minus size={16} /></button>
      <span className="w-8 text-center text-sm" aria-live="polite">{qty}</span>
      <button type="button" aria-label={t('Augmenter la quantité', 'Increase quantity')} disabled={qty >= max} className="p-2 hover:text-gold-dark disabled:opacity-40" onClick={() => onChange(qty + 1)}><Plus size={16} /></button>
    </div>
  )
}

export default function CartDrawer() {
  const c = useCart()
  const { t, loc } = useLang()
  useEffect(() => {
    if (!c.drawerOpen) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && c.setDrawerOpen(false)
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [c])
  if (!c.drawerOpen) return null
  const close = () => c.setDrawerOpen(false)
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-bark/50" onClick={close}>
      <aside role="dialog" aria-modal="true" aria-label={t('Panier', 'Cart')} className="flex h-full w-full max-w-md flex-col bg-cream shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-bark/15 p-5">
          <h2 className="text-2xl">{t('Votre panier', 'Your cart')}</h2>
          <button type="button" onClick={close} aria-label={t('Fermer le panier', 'Close cart')} className="rounded-full p-1 hover:bg-sand"><X /></button>
        </div>
        {c.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="font-serif text-2xl text-forest">{t('Votre panier est vide', 'Your cart is empty')}</p>
            <p className="text-sm">{t('Choisissez un soin pour commencer.', 'Choose a treatment to get started.')}</p>
            <Link to="/boutique" onClick={close} className="btn-primary">{t('Découvrir la boutique', 'Discover the shop')}</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-bark/10 overflow-auto px-5">
              {c.lines.map((l) => (
                <li key={l.variantId} className="flex gap-4 py-4">
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl"><ProductImage product={l.product} /></div>
                  <div className="flex-1">
                    <p className="font-serif text-lg text-forest">{l.product.name}</p>
                    <p className="text-xs">{loc(l.variant.label)}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <QtyStepper qty={l.qty} max={l.variant.stock} label={l.product.name} onChange={(n) => c.setQty(l, n)} />
                      <span className="text-sm font-medium">{fcfa(l.variant.price * l.qty)}</span>
                    </div>
                  </div>
                  <button type="button" aria-label={`${t('Retirer', 'Remove')} ${l.product.name}`} onClick={() => c.remove(l)} className="self-start p-1 text-bark/70 hover:text-red-700"><Trash2 size={18} /></button>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-bark/15 p-5">
              <p className="flex justify-between"><span>{t('Sous-total', 'Subtotal')}</span><span className="font-medium">{fcfa(c.subtotal)}</span></p>
              <p className="text-xs">{t('Frais de livraison calculés à l’étape suivante.', 'Delivery fees are calculated at the next step.')}</p>
              <Link to="/commande" onClick={close} className="btn-primary w-full">{t('Passer la commande', 'Checkout')}</Link>
              <Link to="/panier" onClick={close} className="btn-outline w-full">{t('Voir le panier', 'View cart')}</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
