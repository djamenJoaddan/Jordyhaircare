// Réglages de la boutique : tout ce que le site affiche ou applique, modifiable sans toucher au code.
import { useState } from 'react'
import { useLang, type L } from '../lib/i18n'
import { useSettings } from '../lib/settings'
import { adminApi } from './adminApi'
import { Card, Check, DeleteButton, Err, LText, Num, Status, Text, emptyL, run, useLoad, type Msg, type TT } from './ui'

interface Full {
  shop: { name: string; tagline: L; announcement: L }
  contact: { whatsapp: string; email: string; instagram: string; facebook: string; tiktok: string }
  pickup: { enabled: boolean; label: L; details: L }
  payments: { cod: { enabled: boolean }; mtn: { enabled: boolean; number: string; name: string }; orange: { enabled: boolean; number: string; name: string } }
  content: { heroTitle: L; heroText: L; vision: L; about: { story: L; mission: L; vision: L; values: L }; faq: { q: L; a: L }[]; legal: Record<'conditions' | 'confidentialite' | 'livraison' | 'retours', L> }
  orders: { autoCancelHours: number; alertEmail: string }
}
const TABS = ['boutique', 'livraison', 'paiement', 'promo', 'contenu', 'legal', 'commandes'] as const
type Tab = (typeof TABS)[number]

export function Settings() {
  const { t } = useLang()
  const [tab, setTab] = useState<Tab>('boutique')
  const label: Record<Tab, string> = { boutique: t('Boutique et contacts', 'Shop and contacts'), livraison: t('Livraison', 'Delivery'), paiement: t('Paiement', 'Payment'), promo: t('Codes promo', 'Promo codes'), contenu: t('Textes et FAQ', 'Texts and FAQ'), legal: t('Pages légales', 'Legal pages'), commandes: t('Commandes et alertes', 'Orders and alerts') }
  return (
    <>
      <h1 className="text-4xl">{t('Réglages', 'Settings')}</h1>
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-bark/15 pb-2">
        {TABS.map((k) => <button key={k} role="tab" type="button" aria-selected={tab === k} className={`rounded-full px-4 py-2 text-sm ${tab === k ? 'bg-forest text-cream' : 'hover:bg-sand'}`} onClick={() => setTab(k)}>{label[k]}</button>)}
      </div>
      {tab === 'livraison' ? <><Zones t={t} /><SettingsForm tab={tab} t={t} /></> : tab === 'promo' ? <Discounts t={t} /> : <SettingsForm tab={tab} t={t} />}
    </>
  )
}

// Formulaire des réglages généraux : chargé une fois, enregistré en entier.
function SettingsForm({ tab, t }: { tab: Tab; t: TT }) {
  const { data, setData, error } = useLoad<Full>('/admin/settings')
  const { reload: reloadSite } = useSettings()
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  if (error) return <Err m={error} />
  if (!data) return <p>…</p>
  const s = data
  // Mise à jour d'une branche des réglages : up('contact', { email }) …
  const up = <K extends keyof Full>(k: K, v: Partial<Full[K]>) => setData({ ...s, [k]: { ...s[k], ...v } })
  const content = (v: Partial<Full['content']>) => up('content', v)
  const save = async () => {
    setBusy(true)
    const ok = await run(async () => setData(await adminApi<Full>('PUT', '/admin/settings', s)), setMsg, t('Réglages enregistrés. Ils s’appliquent immédiatement au site.', 'Settings saved. They apply to the site immediately.'))
    setBusy(false)
    if (ok) reloadSite()
  }
  const faq = s.content.faq
  const moveFaq = (i: number, d: -1 | 1) => { const a = [...faq]; [a[i], a[i + d]] = [a[i + d], a[i]]; content({ faq: a }) }

  return (
    <div className="space-y-6">
      {tab === 'boutique' && <>
        <Card title={t('Identité', 'Identity')}>
          <Text label={t('Nom de la boutique', 'Shop name')} value={s.shop.name} onChange={(name) => up('shop', { name })} />
          <LText label={t('Slogan', 'Tagline')} value={s.shop.tagline} onChange={(tagline) => up('shop', { tagline })} />
          <LText label={t('Bandeau d’annonce (haut de page)', 'Announcement bar (top of page)')} value={s.shop.announcement} onChange={(announcement) => up('shop', { announcement })} hint={t('Laissez vide pour masquer le bandeau.', 'Leave empty to hide the bar.')} />
        </Card>
        <Card title={t('Contacts et réseaux sociaux', 'Contacts and social media')} hint={t('Un champ vide est masqué sur le site.', 'An empty field is hidden on the site.')}>
          <div className="grid gap-3 md:grid-cols-2">
            <Text label={t('Numéro WhatsApp (avec indicatif)', 'WhatsApp number (with country code)')} value={s.contact.whatsapp} onChange={(whatsapp) => up('contact', { whatsapp })} placeholder="237 6XX XX XX XX" />
            <Text label="E-mail" type="email" value={s.contact.email} onChange={(email) => up('contact', { email })} />
            <Text label="Instagram" value={s.contact.instagram} onChange={(instagram) => up('contact', { instagram })} placeholder="https://instagram.com/…" />
            <Text label="Facebook" value={s.contact.facebook} onChange={(facebook) => up('contact', { facebook })} placeholder="https://facebook.com/…" />
            <Text label="TikTok" value={s.contact.tiktok} onChange={(tiktok) => up('contact', { tiktok })} placeholder="https://tiktok.com/@…" />
          </div>
        </Card>
      </>}

      {tab === 'livraison' && <Card title={t('Retrait sur place', 'Pickup')}>
        <Check label={t('Proposer le retrait gratuit', 'Offer free pickup')} checked={s.pickup.enabled} onChange={(enabled) => up('pickup', { enabled })} />
        <LText label={t('Libellé', 'Label')} value={s.pickup.label} onChange={(label) => up('pickup', { label })} />
        <LText label={t('Adresse et horaires du point de retrait', 'Pickup address and opening hours')} value={s.pickup.details} onChange={(details) => up('pickup', { details })} rows={3} />
      </Card>}

      {tab === 'paiement' && <Card title={t('Moyens de paiement proposés', 'Payment methods offered')} hint={t('Le numéro Mobile Money s’affiche au client quand il choisit ce moyen.', 'The Mobile Money number is shown to customers who choose that method.')}>
        <Check label={t('Paiement à la livraison', 'Cash on delivery')} checked={s.payments.cod.enabled} onChange={(enabled) => up('payments', { cod: { enabled } })} />
        {(['mtn', 'orange'] as const).map((k) => (
          <div key={k} className="rounded-xl bg-sand/60 p-4">
            <Check label={k === 'mtn' ? 'MTN Mobile Money' : 'Orange Money'} checked={s.payments[k].enabled} onChange={(enabled) => up('payments', { [k]: { ...s.payments[k], enabled } })} />
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <Text label={t('Numéro de réception', 'Receiving number')} value={s.payments[k].number} onChange={(number) => up('payments', { [k]: { ...s.payments[k], number } })} />
              <Text label={t('Nom du titulaire', 'Account holder name')} value={s.payments[k].name} onChange={(name) => up('payments', { [k]: { ...s.payments[k], name } })} />
            </div>
          </div>))}
        {!s.payments.cod.enabled && !s.payments.mtn.enabled && !s.payments.orange.enabled && <Err m={t('Activez au moins un moyen de paiement, sinon personne ne pourra commander.', 'Enable at least one payment method, otherwise nobody can order.')} />}
      </Card>}

      {tab === 'contenu' && <>
        <Card title={t('Page d’accueil', 'Home page')}>
          <LText label={t('Grand titre', 'Main heading')} value={s.content.heroTitle} onChange={(heroTitle) => content({ heroTitle })} />
          <LText label={t('Texte d’introduction', 'Intro text')} value={s.content.heroText} onChange={(heroText) => content({ heroText })} rows={2} />
          <LText label={t('Bloc « Notre vision »', '“Our vision” block')} value={s.content.vision} onChange={(vision) => content({ vision })} rows={4} hint={t('Laissez vide pour masquer ce bloc.', 'Leave empty to hide this block.')} />
        </Card>
        <Card title={t('Page « Notre histoire »', '“Our story” page')} hint={t('Séparez les paragraphes par une ligne vide. Une partie vide est masquée.', 'Separate paragraphs with a blank line. An empty part is hidden.')}>
          <LText label={t('Histoire', 'Story')} value={s.content.about.story} onChange={(story) => content({ about: { ...s.content.about, story } })} rows={5} />
          <LText label="Mission" value={s.content.about.mission} onChange={(mission) => content({ about: { ...s.content.about, mission } })} rows={3} />
          <LText label="Vision" value={s.content.about.vision} onChange={(vision) => content({ about: { ...s.content.about, vision } })} rows={3} />
          <LText label={t('Valeurs', 'Values')} value={s.content.about.values} onChange={(values) => content({ about: { ...s.content.about, values } })} rows={3} />
        </Card>
        <Card title={t('Questions fréquentes', 'FAQ')} hint={t('Les 4 premières s’affichent aussi sur l’accueil.', 'The first 4 are also shown on the home page.')}>
          {faq.map((f, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-sand/60 p-4">
              <LText label={`${t('Question', 'Question')} ${i + 1}`} value={f.q} onChange={(q) => content({ faq: faq.map((x, j) => (j === i ? { ...x, q } : x)) })} />
              <LText label={t('Réponse', 'Answer')} value={f.a} onChange={(a) => content({ faq: faq.map((x, j) => (j === i ? { ...x, a } : x)) })} rows={3} />
              <div className="flex gap-3 text-sm">
                <button type="button" disabled={i === 0} onClick={() => moveFaq(i, -1)}>▲ {t('Monter', 'Up')}</button>
                <button type="button" disabled={i === faq.length - 1} onClick={() => moveFaq(i, 1)}>▼ {t('Descendre', 'Down')}</button>
                <button type="button" className="text-red-700 underline" onClick={() => content({ faq: faq.filter((_, j) => j !== i) })}>{t('Retirer', 'Remove')}</button>
              </div>
            </div>))}
          {faq.length < 40 && <button type="button" className="btn-outline" onClick={() => content({ faq: [...faq, { q: emptyL(), a: emptyL() }] })}>{t('+ Ajouter une question', '+ Add a question')}</button>}
        </Card>
      </>}

      {tab === 'legal' && <Card title={t('Pages légales', 'Legal pages')} hint={t('Ces textes engagent la boutique : faites-les relire avant publication. Séparez les paragraphes par une ligne vide.', 'These texts bind the shop: have them reviewed before publishing. Separate paragraphs with a blank line.')}>
        {([['conditions', t('Conditions générales de vente', 'Terms and conditions')], ['confidentialite', t('Politique de confidentialité', 'Privacy policy')], ['livraison', t('Livraison', 'Delivery')], ['retours', t('Retours et remboursements', 'Returns and refunds')]] as const).map(([k, l]) => (
          <LText key={k} label={l} value={s.content.legal[k]} onChange={(v) => content({ legal: { ...s.content.legal, [k]: v } })} rows={8} />))}
      </Card>}

      {tab === 'commandes' && <Card title={t('Commandes et alertes', 'Orders and alerts')}>
        <Text label={t('E-mail qui reçoit une alerte à chaque commande', 'Email that receives an alert for each order')} type="email" value={s.orders.alertEmail} onChange={(alertEmail) => up('orders', { alertEmail })}
          hint={t('Nécessite le compte d’envoi SMTP configuré sur le serveur (fichier .env). Jamais affiché sur le site.', 'Requires the SMTP sending account configured on the server (.env file). Never shown on the site.')} />
        <Num label={t('Annuler les commandes en attente après (heures, 0 = jamais)', 'Cancel pending orders after (hours, 0 = never)')} value={s.orders.autoCancelHours} onChange={(autoCancelHours) => up('orders', { autoCancelHours })} max={720} />
        <p className="text-xs text-bark/70">{t('Une commande restée « en attente » (non confirmée et non payée) au-delà de ce délai est annulée et son stock est remis en vente. Une commande que vous avez confirmée n’est jamais annulée automatiquement.', 'An order left “pending” (not confirmed and not paid) beyond this delay is cancelled and its stock is put back on sale. An order you confirmed is never cancelled automatically.')}</p>
      </Card>}

      <div className="sticky bottom-0 flex flex-wrap items-center gap-4 rounded-2xl border border-bark/15 bg-white/95 p-4 shadow">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => void save()}>{busy ? '…' : t('Enregistrer les réglages', 'Save settings')}</button>
        <Status m={msg} />
      </div>
    </div>
  )
}

// ---------- Villes de livraison ----------
interface Zone { city: string; fee: number; active: boolean }
function Zones({ t }: { t: TT }) {
  const zones = useLoad<Zone[]>('/admin/delivery-zones')
  const { reload: reloadSite } = useSettings()
  const [msg, setMsg] = useState<Msg>(null)
  const after = (ok: boolean) => { if (ok) { zones.reload(); reloadSite() } }
  const save = (z: Zone) => void run(() => adminApi('PUT', '/admin/delivery-zones', z), setMsg, t('Enregistré.', 'Saved.')).then(after)
  const del = (city: string) => void run(() => adminApi('DELETE', `/admin/delivery-zones/${encodeURIComponent(city)}`), setMsg, t('Ville supprimée.', 'City deleted.')).then(after)
  return (
    <Card title={t('Villes livrées et frais', 'Delivery cities and fees')} hint={t('Le client choisit parmi les villes actives ; les frais s’ajoutent au total.', 'Customers choose among active cities; the fee is added to the total.')}>
      <Err m={zones.error} />
      {(zones.data ?? []).map((z) => <ZoneRow key={`${z.city}-${z.fee}-${z.active}`} z={z} t={t} onSave={save} onDelete={() => del(z.city)} />)}
      <p className="pt-2 text-sm font-medium">{t('Ajouter une ville', 'Add a city')}</p>
      <ZoneRow key={zones.data?.length ?? 0} z={{ city: '', fee: 0, active: true }} t={t} onSave={save} isNew />
      <Status m={msg} />
    </Card>
  )
}
function ZoneRow({ z, t, onSave, onDelete, isNew }: { z: Zone; t: TT; onSave: (z: Zone) => void; onDelete?: () => void; isNew?: boolean }) {
  const [c, setC] = useState(z)
  return (
    <div className="flex flex-wrap items-end gap-3">
      {isNew ? <Text label={t('Ville', 'City')} value={c.city} onChange={(city) => setC({ ...c, city })} /> : <p className="w-48 pb-3 font-medium">{c.city}</p>}
      <Num label={t('Frais (FCFA)', 'Fee (FCFA)')} value={c.fee} onChange={(fee) => setC({ ...c, fee })} />
      <div className="pb-3"><Check label={t('Active', 'Active')} checked={c.active} onChange={(active) => setC({ ...c, active })} /></div>
      <button type="button" className="btn-outline" disabled={c.city.trim().length < 2} onClick={() => onSave({ ...c, city: c.city.trim() })}>{isNew ? t('Ajouter', 'Add') : t('Enregistrer', 'Save')}</button>
      {onDelete && <DeleteButton t={t} onConfirm={onDelete} />}
    </div>
  )
}

// ---------- Codes promo ----------
interface Disc { code: string; percent: number; active: boolean; uses?: number; maxUses?: number | null; expiresAt?: string | null }
function Discounts({ t }: { t: TT }) {
  const discs = useLoad<Disc[]>('/admin/discounts')
  const [msg, setMsg] = useState<Msg>(null)
  const save = (d: Disc) => void run(() => adminApi('PUT', '/admin/discounts', d), setMsg, t('Enregistré.', 'Saved.')).then((ok) => ok && discs.reload())
  const del = (code: string) => void run(() => adminApi('DELETE', `/admin/discounts/${encodeURIComponent(code)}`), setMsg, t('Code supprimé.', 'Code deleted.')).then((ok) => ok && discs.reload())
  return (
    <Card title={t('Codes promo', 'Promo codes')} hint={t('Le client saisit le code dans son panier ; la remise est recalculée par le serveur à la commande.', 'Customers enter the code in their cart; the discount is recalculated by the server on ordering.')}>
      <Err m={discs.error} />
      {(discs.data ?? []).map((d) => <DiscRow key={`${d.code}-${d.percent}-${d.active}-${d.maxUses}-${d.expiresAt}`} d={d} t={t} onSave={save} onDelete={() => del(d.code)} />)}
      <p className="pt-2 text-sm font-medium">{t('Ajouter un code', 'Add a code')}</p>
      <DiscRow key={discs.data?.length ?? 0} d={{ code: '', percent: 10, active: true }} t={t} onSave={save} isNew />
      <Status m={msg} />
    </Card>
  )
}
function DiscRow({ d, t, onSave, onDelete, isNew }: { d: Disc; t: TT; onSave: (d: Disc) => void; onDelete?: () => void; isNew?: boolean }) {
  const [c, setC] = useState({ ...d, expires: d.expiresAt ? d.expiresAt.slice(0, 10) : '', max: d.maxUses ?? 0 })
  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-bark/10 pb-3">
      {isNew ? <Text className="w-40" label="Code" value={c.code} onChange={(code) => setC({ ...c, code: code.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })} /> : <p className="w-40 pb-3 font-medium">{c.code}</p>}
      <Num label={t('Remise (%)', 'Discount (%)')} value={c.percent} onChange={(percent) => setC({ ...c, percent })} min={1} max={100} className="w-24" />
      <Num label={t('Utilisations max (0 = illimité)', 'Max uses (0 = unlimited)')} value={c.max} onChange={(max) => setC({ ...c, max })} className="w-28" />
      <Text className="w-44" type="date" label={t('Expire le (facultatif)', 'Expires on (optional)')} value={c.expires} onChange={(expires) => setC({ ...c, expires })} />
      <div className="pb-3"><Check label={t('Actif', 'Active')} checked={c.active} onChange={(active) => setC({ ...c, active })} /></div>
      {d.uses !== undefined && <span className="pb-3 text-xs">{d.uses} {t('utilisation(s)', 'use(s)')}</span>}
      <button type="button" className="btn-outline" disabled={c.code.trim().length < 3} onClick={() => onSave({ code: c.code.trim(), percent: c.percent, active: c.active, maxUses: c.max || null, expiresAt: c.expires ? new Date(`${c.expires}T23:59:59`).toISOString() : null })}>{isNew ? t('Ajouter', 'Add') : t('Enregistrer', 'Save')}</button>
      {onDelete && <DeleteButton t={t} onConfirm={onDelete} />}
    </div>
  )
}
