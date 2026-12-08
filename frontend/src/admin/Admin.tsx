import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { API_URL } from '../lib/api'
import { fcfa } from '../lib/format'
import { useLang, type L } from '../lib/i18n'
import { AuthError, adminApi, getToken, setToken } from './adminApi'
import { Card, Err, useLoad } from './ui'
export { Products } from './Products'
export { Settings } from './SettingsPage'

const date = (d: string) => new Date(d).toLocaleString()

// Nombre de commandes en attente, rafraîchi chaque minute et à chaque changement de page.
function usePending(enabled: boolean) {
  const [n, setN] = useState(0)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!enabled) return
    let alive = true
    const load = () => adminApi<{ pendingOrders: number }>('GET', '/admin/stats').then((s) => alive && setN(s.pendingOrders)).catch(() => { /* ignoré */ })
    void load()
    const id = setInterval(load, 60_000)
    return () => { alive = false; clearInterval(id) }
  }, [enabled, pathname])
  return n
}

// ---------- Coque : connexion + navigation ----------
export function AdminShell() {
  const { t, lang, setLang } = useLang()
  const [authed, setAuthed] = useState(!!getToken())
  const pending = usePending(authed && !!API_URL)
  useEffect(() => {
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m)
    const out = () => setAuthed(false)
    window.addEventListener('jordy-logout', out)
    return () => { m.remove(); window.removeEventListener('jordy-logout', out) }
  }, [])
  if (!API_URL) return <div className="container-x py-20"><Err m={t('Serveur non configuré : définissez VITE_API_URL pour utiliser l’administration.', 'Server not configured: set VITE_API_URL to use the admin area.')} /></div>
  if (!authed) return <Login onDone={() => setAuthed(true)} />
  const tab = ({ isActive }: { isActive: boolean }) => `rounded-full px-4 py-2 text-sm ${isActive ? 'bg-forest text-cream' : 'hover:bg-sand'}`
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-bark/15 bg-white print:hidden">
        <div className="container-x flex flex-wrap items-center gap-2 py-3">
          <span className="mr-4 font-serif text-xl text-forest">JORDY · Admin</span>
          <nav className="flex flex-1 flex-wrap gap-1" aria-label="Admin">
            <NavLink end to="/admin" className={tab}>{t('Tableau de bord', 'Dashboard')}</NavLink>
            <NavLink to="/admin/commandes" className={tab}>{t('Commandes', 'Orders')}{pending > 0 && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs text-forest" aria-label={t(`${pending} en attente`, `${pending} pending`)}>{pending}</span>}</NavLink>
            <NavLink to="/admin/produits" className={tab}>{t('Produits', 'Products')}</NavLink>
            <NavLink to="/admin/reglages" className={tab}>{t('Réglages', 'Settings')}</NavLink>
            <NavLink to="/admin/messages" className={tab}>Messages</NavLink>
          </nav>
          <button type="button" className="text-sm underline" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}>{lang === 'fr' ? 'EN' : 'FR'}</button>
          <button type="button" className="btn-outline !py-1.5" onClick={() => { setToken(null); setAuthed(false) }}>{t('Déconnexion', 'Log out')}</button>
        </div>
      </header>
      <main className="container-x space-y-6 py-8"><Outlet /></main>
    </div>
  )
}

function Login({ onDone }: { onDone: () => void }) {
  const { t } = useLang()
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try { const r = await adminApi<{ token: string }>('POST', '/admin/auth/login', { email, password }); setToken(r.token); onDone() }
    catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }
  return (
    <div className="grid min-h-screen place-items-center bg-sand p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl">{t('Administration', 'Administration')}</h1>
        <div><label className="label" htmlFor="ae">E-mail</label><input id="ae" type="email" autoComplete="username" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="ap">{t('Mot de passe', 'Password')}</label><input id="ap" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Err m={error} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? '…' : t('Se connecter', 'Log in')}</button>
      </form>
    </div>
  )
}

// ---------- Tableau de bord ----------
interface Stats { totalOrders: number; pendingOrders: number; revenue: number; paidOrders: number; bestSellers: { _id: string; qty: number }[]; lowStock: { name: string; variants: { id: string; label: L; stock: number }[] }[] }
export function Dashboard() {
  const { t, loc } = useLang()
  const { data, error } = useLoad<Stats>('/admin/stats')
  if (error) return <Err m={error} />
  if (!data) return <p>…</p>
  const kpi = [[t('Commandes', 'Orders'), String(data.totalOrders)], [t('En attente', 'Pending'), String(data.pendingOrders)], [t('Chiffre d’affaires (payé)', 'Revenue (paid)'), fcfa(data.revenue)], [t('Commandes payées', 'Paid orders'), String(data.paidOrders)]]
  return (
    <>
      <h1 className="text-4xl">{t('Tableau de bord', 'Dashboard')}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{kpi.map(([k, v]) => <div key={k} className="rounded-2xl bg-white p-5 border border-bark/15"><p className="text-sm">{k}</p><p className="mt-1 font-serif text-3xl text-forest">{v}</p></div>)}</div>
      <p className="text-xs">{t('Le chiffre d’affaires ne compte que les commandes dont le paiement est « payé » et qui ne sont pas annulées.', 'Revenue only counts orders whose payment is “paid” and that are not cancelled.')}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title={t('Meilleures ventes', 'Best sellers')}>{data.bestSellers.length === 0 ? <p className="text-sm">{t('Aucune vente pour le moment.', 'No sales yet.')}</p> : <ul className="space-y-1 text-sm">{data.bestSellers.map((b) => <li key={b._id} className="flex justify-between"><span>{b._id}</span><span>{b.qty}</span></li>)}</ul>}</Card>
        <Card title={t('Stock faible (5 ou moins)', 'Low stock (5 or fewer)')}>{data.lowStock.length === 0 ? <p className="text-sm">{t('Aucun produit en stock faible.', 'No low-stock products.')}</p> : <ul className="space-y-1 text-sm">{data.lowStock.flatMap((p) => p.variants.filter((v) => v.stock <= 5).map((v) => <li key={v.id} className="flex justify-between"><span>{p.name} · {loc(v.label)}</span><span className="font-medium text-red-700">{v.stock}</span></li>))}</ul>}</Card>
      </div>
    </>
  )
}

// ---------- Commandes ----------
const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const
const PAYMENTS = ['pending', 'paid', 'failed', 'cancelled', 'refunded'] as const
interface Order { number: string; createdAt: string; status: string; subtotal: number; discount: number; discountCode?: string; deliveryFee: number; total: number
  customer: { fullName: string; phone: string; email?: string }; delivery: { method: string; city: string; quarter?: string; address?: string; notes?: string }
  payment: { method: string; status: string; reference?: string }; items: { name: string; variantLabel: string; qty: number; unitPrice: number }[] }

export function Orders() {
  const { t } = useLang()
  const [status, setStatus] = useState(''); const [search, setSearch] = useState(''); const [q, setQ] = useState(''); const [open, setOpen] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const qs = new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { search: q } : {}) }).toString()
  const { data, error, reload } = useLoad<{ items: Order[]; total: number }>(`/admin/orders${qs ? `?${qs}` : ''}`)
  const sl = (s: string) => ({ pending: t('En attente', 'Pending'), confirmed: t('Confirmée', 'Confirmed'), processing: t('En préparation', 'Processing'), shipped: t('Expédiée', 'Shipped'), delivered: t('Livrée', 'Delivered'), cancelled: t('Annulée', 'Cancelled') } as Record<string, string>)[s] ?? s
  const pl = (s: string) => ({ pending: t('En attente', 'Pending'), paid: t('Payé', 'Paid'), failed: t('Échoué', 'Failed'), cancelled: t('Annulé', 'Cancelled'), refunded: t('Remboursé', 'Refunded') } as Record<string, string>)[s] ?? s
  const patch = async (o: Order, body: { status?: string; paymentStatus?: string }) => {
    setMsg('')
    try { await adminApi('PATCH', `/admin/orders/${o.number}`, body); reload() } catch (e) { if (e instanceof AuthError) window.dispatchEvent(new Event('jordy-logout')); else setMsg((e as Error).message) }
  }
  return (
    <>
      <h1 className="text-4xl print:hidden">{t('Commandes', 'Orders')}</h1>
      <form className="flex flex-wrap items-end gap-3 print:hidden" onSubmit={(e) => { e.preventDefault(); setQ(search) }}>
        <div><label className="label" htmlFor="os">{t('Statut', 'Status')}</label><select id="os" className="field" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">{t('Tous', 'All')}</option>{STATUSES.map((s) => <option key={s} value={s}>{sl(s)}</option>)}</select></div>
        <div><label className="label" htmlFor="oq">{t('Recherche (n°, nom, téléphone)', 'Search (no., name, phone)')}</label><input id="oq" className="field" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <button className="btn-outline">{t('Rechercher', 'Search')}</button>
      </form>
      <Err m={error || msg} />
      {!data ? <p>…</p> : data.items.length === 0 ? <p className="rounded-2xl bg-sand p-6 text-sm">{t('Aucune commande.', 'No orders.')}</p> : (
        <ul className="space-y-3">{data.items.map((o) => (
          <li key={o.number} className="rounded-2xl border border-bark/15 bg-white p-4 print:border-0">
            <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 text-left print:hidden" aria-expanded={open === o.number} onClick={() => setOpen(open === o.number ? null : o.number)}>
              <span className="font-medium text-forest">{o.number}</span><span className="text-sm">{o.customer.fullName}</span><span className="text-sm">{fcfa(o.total)}</span>
              <span className="rounded-full bg-sand px-3 py-1 text-xs">{sl(o.status)}</span><span className={`rounded-full px-3 py-1 text-xs ${o.payment.status === 'paid' ? 'bg-forest-100' : 'bg-gold-light/60'}`}>{pl(o.payment.status)}</span>
            </button>
            {open === o.number && (
              <div id="print-area" className="mt-4 space-y-3 border-t border-bark/15 pt-4 text-sm">
                <p className="hidden font-serif text-2xl print:block">JORDY Haircare · {t('Facture / commande', 'Invoice / order')} {o.number}</p>
                <p>{date(o.createdAt)}</p>
                <p><strong>{o.customer.fullName}</strong> · {o.customer.phone}{o.customer.email ? ` · ${o.customer.email}` : ''}</p>
                <p>{o.delivery.method === 'pickup' ? t('Retrait', 'Pickup') : `${o.delivery.city}, ${o.delivery.quarter ?? ''}, ${o.delivery.address ?? ''}`}{o.delivery.notes ? ` · ${o.delivery.notes}` : ''}</p>
                <table className="w-full text-left"><tbody>{o.items.map((i, k) => <tr key={k} className="border-b border-bark/10"><td className="py-1">{i.qty} × {i.name} ({i.variantLabel})</td><td className="text-right">{fcfa(i.unitPrice * i.qty)}</td></tr>)}</tbody></table>
                <p className="text-right">{t('Sous-total', 'Subtotal')} {fcfa(o.subtotal)}{o.discount ? ` · ${o.discountCode} −${fcfa(o.discount)}` : ''} · {t('Livraison', 'Delivery')} {fcfa(o.deliveryFee)} · <strong>Total {fcfa(o.total)}</strong></p>
                <p>{t('Paiement', 'Payment')} : {o.payment.method.toUpperCase()}{o.payment.reference ? ` · ref ${o.payment.reference}` : ''}</p>
                <div className="flex flex-wrap gap-3 print:hidden">
                  <div><label className="label" htmlFor={`st-${o.number}`}>{t('Statut de la commande', 'Order status')}</label><select id={`st-${o.number}`} className="field" value={o.status} disabled={o.status === 'cancelled'} onChange={(e) => patch(o, { status: e.target.value })}>{STATUSES.map((s) => <option key={s} value={s}>{sl(s)}</option>)}</select></div>
                  <div><label className="label" htmlFor={`pt-${o.number}`}>{t('Statut du paiement', 'Payment status')}</label><select id={`pt-${o.number}`} className="field" value={o.payment.status} onChange={(e) => patch(o, { paymentStatus: e.target.value })}>{PAYMENTS.map((s) => <option key={s} value={s}>{pl(s)}</option>)}</select></div>
                  <button type="button" className="btn-outline self-end" onClick={() => window.print()}>{t('Imprimer', 'Print')}</button>
                </div>
              </div>)}
          </li>))}</ul>)}
    </>
  )
}

// ---------- Messages et abonnés ----------
export function Inbox() {
  const { t } = useLang()
  const m = useLoad<{ _id: string; name: string; phone?: string; message: string; createdAt: string }[]>('/admin/messages')
  const s = useLoad<{ _id: string; email: string; createdAt: string }[]>('/admin/subscribers')
  return (
    <>
      <h1 className="text-4xl">Messages</h1><Err m={m.error} />
      {m.data && (m.data.length === 0 ? <p className="rounded-2xl bg-sand p-6 text-sm">{t('Aucun message.', 'No messages.')}</p> : <ul className="space-y-3">{m.data.map((x) => <li key={x._id} className="rounded-2xl border border-bark/15 bg-white p-4 text-sm"><p className="font-medium text-forest">{x.name}{x.phone ? ` · ${x.phone}` : ''} <span className="font-normal text-bark/70">· {date(x.createdAt)}</span></p><p className="mt-1 whitespace-pre-wrap">{x.message}</p></li>)}</ul>)}
      <Card title={t('Abonnés à la newsletter', 'Newsletter subscribers')}><Err m={s.error} />{s.data && (s.data.length === 0 ? <p className="text-sm">{t('Aucun abonné.', 'No subscribers.')}</p> : <ul className="text-sm">{s.data.map((x) => <li key={x._id}>{x.email}</li>)}</ul>)}</Card>
    </>
  )
}
