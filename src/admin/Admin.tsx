import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { API_URL } from '../lib/api'
import { fcfa } from '../lib/format'
import { useLang, type L } from '../lib/i18n'
import { AuthError, adminApi, getToken, setToken } from './adminApi'

// ---------- Utilitaires ----------
function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    adminApi<T>('GET', path).then((d) => alive && (setData(d), setError(''))).catch((e: Error) => {
      if (e instanceof AuthError) window.dispatchEvent(new Event('jordy-logout'))
      else if (alive) setError(e.message)
    })
    return () => { alive = false }
  }, [path, tick])
  return { data, error, reload: useCallback(() => setTick((n) => n + 1), []) }
}
const Err = ({ m }: { m: string }) => (m ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{m}</p> : null)
const Card = ({ title, children }: { title: string; children: ReactNode }) => <div className="rounded-2xl border border-bark/15 bg-white p-5"><h2 className="mb-3 text-xl">{title}</h2>{children}</div>
const date = (d: string) => new Date(d).toLocaleString()

// ---------- Coque : connexion + navigation ----------
export function AdminShell() {
  const { t, lang, setLang } = useLang()
  const [authed, setAuthed] = useState(!!getToken())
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
            <NavLink to="/admin/commandes" className={tab}>{t('Commandes', 'Orders')}</NavLink>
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

// ---------- Produits ----------
interface Variant { id: string; label: L; price: number; stock: number; quantity?: number }
interface AProduct { id: string; name: string; published: boolean; featured: boolean; salePrice?: number; variants: Variant[] }
export function Products() {
  const { data, error, reload } = useLoad<AProduct[]>('/admin/products')
  const { t, loc } = useLang()
  if (error) return <Err m={error} />
  if (!data) return <p>…</p>
  return <><h1 className="text-4xl">{t('Produits', 'Products')}</h1>{data.map((p) => <ProductRow key={p.id} p={p} reload={reload} t={t} loc={loc} />)}</>
}
function ProductRow({ p, reload, t, loc }: { p: AProduct; reload: () => void; t: (a: string, b: string) => string; loc: (l: L) => string }) {
  const [v, setV] = useState(p.variants); const [sale, setSale] = useState(p.salePrice?.toString() ?? ''); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const send = async (body: object, ok: string) => {
    try { await adminApi('PATCH', `/admin/products/${p.id}`, body); setMsg({ ok: true, text: ok }); reload() } catch (e) { if (e instanceof AuthError) window.dispatchEvent(new Event('jordy-logout')); else setMsg({ ok: false, text: (e as Error).message }) }
  }
  const set = (i: number, k: 'price' | 'stock', val: string) => setV(v.map((x, j) => (j === i ? { ...x, [k]: Math.max(0, Math.floor(Number(val) || 0)) } : x)))
  return (
    <Card title={p.name}>
      <div className="space-y-3">
        {v.map((x, i) => (
          <div key={x.id} className="flex flex-wrap items-end gap-3">
            <span className="w-32 text-sm font-medium">{loc(x.label)}</span>
            <div><label className="label" htmlFor={`pr-${x.id}`}>{t('Prix (FCFA)', 'Price (FCFA)')}</label><input id={`pr-${x.id}`} type="number" min={0} className="field w-32" value={x.price} onChange={(e) => set(i, 'price', e.target.value)} /></div>
            <div><label className="label" htmlFor={`sk-${x.id}`}>Stock</label><input id={`sk-${x.id}`} type="number" min={0} className="field w-28" value={x.stock} onChange={(e) => set(i, 'stock', e.target.value)} /></div>
          </div>))}
        {p.variants.length === 1 && <div><label className="label" htmlFor={`sp-${p.id}`}>{t('Prix promo (vide = aucune)', 'Sale price (empty = none)')}</label><input id={`sp-${p.id}`} type="number" min={0} className="field w-40" value={sale} onChange={(e) => setSale(e.target.value)} /></div>}
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="btn-primary" onClick={() => send({ variants: v, ...(p.variants.length === 1 ? { salePrice: sale === '' ? null : Number(sale) } : {}) }, t('Enregistré.', 'Saved.'))}>{t('Enregistrer prix et stock', 'Save price and stock')}</button>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-forest" checked={p.published} onChange={(e) => send({ published: e.target.checked }, t('Visibilité mise à jour.', 'Visibility updated.'))} />{t('Publié', 'Published')}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-forest" checked={p.featured} onChange={(e) => send({ featured: e.target.checked }, t('Mise en avant mise à jour.', 'Featured updated.'))} />{t('Mis en avant', 'Featured')}</label>
        </div>
        {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-forest' : 'text-red-700'}`}>{msg.text}</p>}
        <p className="text-xs">{t('Les textes et photos des produits se modifient pour l’instant dans le code (données du catalogue).', 'Product texts and photos are still edited in the code (catalog data) for now.')}</p>
      </div>
    </Card>
  )
}

// ---------- Réglages : livraison + codes promo ----------
interface Zone { _id?: string; city: string; fee: number; active: boolean }
interface Disc { _id?: string; code: string; percent: number; active: boolean; uses?: number }
export function Settings() {
  const { t } = useLang()
  const zones = useLoad<Zone[]>('/admin/delivery-zones'); const discs = useLoad<Disc[]>('/admin/discounts')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const put = async (path: string, body: object, done: () => void) => {
    try { await adminApi('PUT', path, body); setMsg({ ok: true, text: t('Enregistré.', 'Saved.') }); done() } catch (e) { if (e instanceof AuthError) window.dispatchEvent(new Event('jordy-logout')); else setMsg({ ok: false, text: (e as Error).message }) }
  }
  return (
    <>
      <h1 className="text-4xl">{t('Réglages', 'Settings')}</h1>
      {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-forest' : 'text-red-700'}`}>{msg.text}</p>}
      <Card title={t('Frais de livraison', 'Delivery fees')}>
        <Err m={zones.error} />
        {(zones.data ?? []).map((z) => <ZoneRow key={z.city + z.fee + z.active} z={z} t={t} onSave={(b) => put('/admin/delivery-zones', b, zones.reload)} />)}
        <p className="mb-2 mt-4 text-sm font-medium">{t('Ajouter une ville', 'Add a city')}</p>
        <ZoneRow z={{ city: '', fee: 0, active: true }} t={t} onSave={(b) => put('/admin/delivery-zones', b, zones.reload)} isNew />
      </Card>
      <Card title={t('Codes promo', 'Promo codes')}>
        <Err m={discs.error} />
        {(discs.data ?? []).map((d) => <DiscRow key={d.code + d.percent + d.active} d={d} t={t} onSave={(b) => put('/admin/discounts', b, discs.reload)} />)}
        <p className="mb-2 mt-4 text-sm font-medium">{t('Ajouter un code', 'Add a code')}</p>
        <DiscRow d={{ code: '', percent: 10, active: true }} t={t} onSave={(b) => put('/admin/discounts', b, discs.reload)} isNew />
      </Card>
    </>
  )
}
type TT = (a: string, b: string) => string
function ZoneRow({ z, t, onSave, isNew }: { z: Zone; t: TT; onSave: (b: Zone) => void; isNew?: boolean }) {
  const [c, setC] = useState(z); const id = `z-${isNew ? 'new' : z.city}`
  return (
    <div className="mb-2 flex flex-wrap items-end gap-3">
      <div><label className="label" htmlFor={`${id}-c`}>{t('Ville', 'City')}</label><input id={`${id}-c`} className="field" value={c.city} readOnly={!isNew} onChange={(e) => setC({ ...c, city: e.target.value })} /></div>
      <div><label className="label" htmlFor={`${id}-f`}>{t('Frais (FCFA)', 'Fee (FCFA)')}</label><input id={`${id}-f`} type="number" min={0} className="field w-32" value={c.fee} onChange={(e) => setC({ ...c, fee: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} /></div>
      <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" className="accent-forest" checked={c.active} onChange={(e) => setC({ ...c, active: e.target.checked })} />{t('Active', 'Active')}</label>
      <button type="button" className="btn-outline" disabled={c.city.trim().length < 2} onClick={() => onSave({ city: c.city.trim(), fee: c.fee, active: c.active })}>{t('Enregistrer', 'Save')}</button>
    </div>
  )
}
function DiscRow({ d, t, onSave, isNew }: { d: Disc; t: TT; onSave: (b: Disc) => void; isNew?: boolean }) {
  const [c, setC] = useState(d); const id = `d-${isNew ? 'new' : d.code}`
  return (
    <div className="mb-2 flex flex-wrap items-end gap-3">
      <div><label className="label" htmlFor={`${id}-c`}>Code</label><input id={`${id}-c`} className="field" value={c.code} readOnly={!isNew} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase() })} /></div>
      <div><label className="label" htmlFor={`${id}-p`}>{t('Remise (%)', 'Discount (%)')}</label><input id={`${id}-p`} type="number" min={1} max={100} className="field w-28" value={c.percent} onChange={(e) => setC({ ...c, percent: Math.min(100, Math.max(1, Math.floor(Number(e.target.value) || 1))) })} /></div>
      <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" className="accent-forest" checked={c.active} onChange={(e) => setC({ ...c, active: e.target.checked })} />{t('Actif', 'Active')}</label>
      {d.uses !== undefined && <span className="pb-3 text-xs">{d.uses} {t('utilisations', 'uses')}</span>}
      <button type="button" className="btn-outline" disabled={c.code.trim().length < 3} onClick={() => onSave({ code: c.code.trim(), percent: c.percent, active: c.active })}>{t('Enregistrer', 'Save')}</button>
    </div>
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
