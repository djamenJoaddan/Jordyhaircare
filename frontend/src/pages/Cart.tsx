import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { useCart } from '../lib/cart'
import { fcfa } from '../lib/format'
import { useSeo } from '../lib/seo'
import { useLang } from '../lib/i18n'
import ProductImage from '../components/ProductImage'
import { QtyStepper } from '../components/CartDrawer'

export default function Cart() {
  const { t, loc } = useLang()
  useSeo(t('Mon panier · JORDY Haircare', 'My cart · JORDY Haircare'), t('Votre panier JORDY Haircare.', 'Your JORDY Haircare cart.'))
  const c = useCart()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  if (c.lines.length === 0) return (
    <div className="container-x py-24 text-center">
      <h1 className="text-4xl">{t('Votre panier est vide', 'Your cart is empty')}</h1>
      <p className="mt-3 text-sm">{t('Ajoutez un soin pour commencer votre commande.', 'Add a treatment to start your order.')}</p>
      <Link to="/boutique" className="btn-primary mt-6">{t('Continuer mes achats', 'Continue shopping')}</Link>
    </div>
  )
  return (
    <div className="container-x py-12">
      <h1 className="text-5xl">{t('Mon panier', 'My cart')}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-bark/15 rounded-2xl bg-white px-5">
          {c.lines.map((l) => (
            <li key={l.variantId} className="flex gap-4 py-5">
              <div className="h-28 w-24 shrink-0 overflow-hidden rounded-xl"><ProductImage product={l.product} /></div>
              <div className="flex-1">
                <Link to={`/produit/${l.product.slug}`} className="font-serif text-xl text-forest hover:text-gold-dark">{l.product.name}</Link>
                <p className="text-xs">{loc(l.variant.label)} · {fcfa(l.variant.price)}</p>
                <div className="mt-3 flex items-center justify-between">
                  <QtyStepper qty={l.qty} max={l.variant.stock} label={l.product.name} onChange={(n) => c.setQty(l, n)} />
                  <span className="font-medium">{fcfa(l.variant.price * l.qty)}</span>
                </div>
                {l.qty >= l.variant.stock && <p className="mt-1 text-xs text-bark/70">{t('Stock maximum atteint.', 'Maximum stock reached.')}</p>}
              </div>
              <button type="button" aria-label={`${t('Retirer', 'Remove')} ${l.product.name}`} onClick={() => c.remove(l)} className="self-start p-1 hover:text-red-700"><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
        <aside className="h-fit space-y-4 rounded-2xl bg-sand p-6">
          <h2 className="text-2xl">{t('Récapitulatif', 'Summary')}</h2>
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const ok = await c.applyCode(code); setMsg({ ok, text: ok ? t('Code appliqué.', 'Code applied.') : t('Ce code n’est pas valide.', 'This code is not valid.') }); if (ok) setCode('') }}>
            <label htmlFor="code" className="sr-only">{t('Code promo', 'Promo code')}</label>
            <input id="code" className="field" placeholder={t('Code promo', 'Promo code')} value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn-outline" type="submit">{t('Appliquer', 'Apply')}</button>
          </form>
          {msg && <p role="status" className={`text-xs ${msg.ok ? 'text-forest' : 'text-red-700'}`}>{msg.text}</p>}
          <p className="flex justify-between text-sm"><span>{t('Sous-total', 'Subtotal')}</span><span>{fcfa(c.subtotal)}</span></p>
          {c.discount > 0 && <p className="flex justify-between text-sm text-forest"><span>{t('Code', 'Code')} {c.code} (−{c.discountPercent} %)</span><span>−{fcfa(c.discount)}</span></p>}
          <p className="flex justify-between border-t border-bark/20 pt-3 font-medium"><span>{t('Total avant livraison', 'Total before delivery')}</span><span>{fcfa(c.subtotal - c.discount)}</span></p>
          <Link to="/commande" className="btn-primary w-full">{t('Passer la commande', 'Checkout')}</Link>
          <Link to="/boutique" className="btn-outline w-full">{t('Continuer mes achats', 'Continue shopping')}</Link>
        </aside>
      </div>
    </div>
  )
}
