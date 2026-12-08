import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Languages, Menu, ShoppingBag, X } from 'lucide-react'
import { useSettings } from '../lib/settings'
import { useCart } from '../lib/cart'
import { useLang } from '../lib/i18n'
import CartDrawer from './CartDrawer'

const YEAR = new Date().getFullYear()

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { count, setDrawerOpen } = useCart()
  const { lang, setLang, t, loc } = useLang()
  const { pathname } = useLocation()
  const { settings: S, whatsappLink } = useSettings()
  const C = S.contact
  // Ferme le menu mobile à chaque changement de page (ajusté pendant le rendu, sans effet).
  const [prevPath, setPrevPath] = useState(pathname)
  if (pathname !== prevPath) { setPrevPath(pathname); setOpen(false) }
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const nav = [
    { to: '/boutique', label: t('Boutique', 'Shop') },
    { to: '/a-propos', label: t('Notre histoire', 'Our story') },
    { to: '/faq', label: 'FAQ' },
    { to: '/contact', label: 'Contact' },
  ]
  const link = ({ isActive }: { isActive: boolean }) => `py-2 text-sm hover:text-gold-dark ${isActive ? 'text-gold-dark font-medium' : ''}`
  const wa = whatsappLink('Bonjour JORDY Haircare, j’ai une question.')
  const other = lang === 'fr' ? 'en' : 'fr'
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[60] focus:rounded focus:bg-white focus:p-2">{t('Aller au contenu', 'Skip to content')}</a>
      {loc(S.shop.announcement) && <p className="bg-forest px-4 py-2 text-center text-xs text-cream">{loc(S.shop.announcement)}</p>}
      <header className="sticky top-0 z-40 border-b border-bark/10 bg-cream/95 backdrop-blur">
        <div className="container-x flex h-16 items-center justify-between">
          <button type="button" className="p-2 md:hidden" aria-label={t('Ouvrir le menu', 'Open menu')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <Link to="/" className="flex items-center gap-3" aria-label={t('JORDY Haircare, accueil', 'JORDY Haircare, home')}>
            <img src="/logo-sm.webp" alt="" width={44} height={44} className="h-11 w-11 rounded-full" />
            <span className="font-serif text-xl font-semibold tracking-wide text-forest">JORDY <span className="text-gold-dark">Haircare</span></span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex" aria-label={t('Navigation principale', 'Main navigation')}>
            {nav.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setLang(other)} lang={other} aria-label={other === 'en' ? 'Switch to English' : 'Passer en français'}
              className="flex items-center gap-1 rounded-full px-2.5 py-2 text-sm font-medium hover:bg-sand">
              <Languages size={18} aria-hidden="true" />{other.toUpperCase()}
            </button>
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label={`${t('Ouvrir le panier', 'Open cart')}, ${count} ${t(count > 1 ? 'articles' : 'article', count > 1 ? 'items' : 'item')}`} className="relative p-2">
              <ShoppingBag />
              {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-dark px-1 text-[11px] font-medium text-white">{count}</span>}
            </button>
          </div>
        </div>
        {open && (
          <nav className="container-x flex flex-col border-t border-bark/10 pb-4 md:hidden" aria-label={t('Menu mobile', 'Mobile menu')}>
            {nav.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}
          </nav>
        )}
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="bg-forest text-cream">
        <div className="container-x grid gap-10 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <img src="/logo-sm.webp" alt="JORDY Haircare" width={72} height={72} className="rounded-full" loading="lazy" />
            <p className="mt-4 max-w-sm font-serif text-xl italic">{loc(S.shop.tagline)}</p>
          </div>
          <div>
            <h2 className="mb-3 text-lg text-gold-light">{t('Boutique', 'Shop')}</h2>
            <ul className="space-y-2 text-sm">
              <li><Link to="/boutique" className="hover:underline">{t('Tous les produits', 'All products')}</Link></li>
              <li><Link to="/panier" className="hover:underline">{t('Mon panier', 'My cart')}</Link></li>
              <li><Link to="/faq" className="hover:underline">FAQ</Link></li>
              <li><Link to="/livraison" className="hover:underline">{t('Livraison', 'Delivery')}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-lg text-gold-light">{t('Nous joindre', 'Get in touch')}</h2>
            <ul className="space-y-2 text-sm">
              {wa && <li><a href={wa} className="hover:underline" target="_blank" rel="noreferrer">WhatsApp</a></li>}
              {C.email && <li><a href={`mailto:${C.email}`} className="hover:underline">{C.email}</a></li>}
              {C.instagram && <li><a href={C.instagram} className="hover:underline" target="_blank" rel="noreferrer">Instagram</a></li>}
              {C.facebook && <li><a href={C.facebook} className="hover:underline" target="_blank" rel="noreferrer">Facebook</a></li>}
              {C.tiktok && <li><a href={C.tiktok} className="hover:underline" target="_blank" rel="noreferrer">TikTok</a></li>}
              <li><Link to="/contact" className="hover:underline">{t('Formulaire de contact', 'Contact form')}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-cream/15 py-5 text-center text-xs">
          © {YEAR} {S.shop.name} ·{' '}
          <Link to="/confidentialite" className="hover:underline">{t('Confidentialité', 'Privacy')}</Link> ·{' '}
          <Link to="/conditions" className="hover:underline">{t('Conditions générales', 'Terms')}</Link> ·{' '}
          <Link to="/retours" className="hover:underline">{t('Retours', 'Returns')}</Link>
        </div>
      </footer>
      <CartDrawer />
    </div>
  )
}
