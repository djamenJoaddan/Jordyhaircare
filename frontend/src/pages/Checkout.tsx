import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCart } from '../lib/cart'
import { fcfa } from '../lib/format'
import { useSettings } from '../lib/settings'
import { useSeo } from '../lib/seo'
import { useLang } from '../lib/i18n'
import { API_URL, api } from '../lib/api'

const makeSchema = (t: (fr: string, en: string) => string) => z.object({
  fullName: z.string().trim().min(2, t('Indiquez votre nom complet.', 'Enter your full name.')),
  email: z.string().trim().email(t('Adresse e-mail invalide.', 'Invalid email address.')).or(z.literal('')),
  // Espaces, points et tirets ignorés : « 6 12 34 56 78 », « +237 612-345-678 »… sont acceptés.
  phone: z.string().trim().refine((v) => /^(\+?237)?6\d{8}$/.test(v.replace(/[\s.-]/g, '')), t('Numéro camerounais invalide (ex. 6 12 34 56 78).', 'Invalid Cameroonian number (e.g. 6 12 34 56 78).')),
  method: z.enum(['delivery', 'pickup']),
  city: z.string().min(1),
  quarter: z.string().trim().optional(),
  address: z.string().trim().optional(),
  payment: z.enum(['cod', 'mtn', 'orange']),
  notes: z.string().trim().max(300).optional(),
}).superRefine((v, ctx) => {
  if (v.method === 'delivery') {
    if (!v.quarter) ctx.addIssue({ code: 'custom', path: ['quarter'], message: t('Indiquez votre quartier.', 'Enter your neighborhood.') })
    if (!v.address || v.address.length < 5) ctx.addIssue({ code: 'custom', path: ['address'], message: t('Ajoutez un point de repère ou une adresse précise.', 'Add a landmark or a precise address.') })
  }
})
type Form = z.infer<ReturnType<typeof makeSchema>>
const PAY_FR = { cod: 'Paiement à la livraison', mtn: 'MTN Mobile Money', orange: 'Orange Money' }
const PAY_EN = { cod: 'Cash on delivery', mtn: 'MTN Mobile Money', orange: 'Orange Money' }

// Brouillon du formulaire, gardé si la page est rechargée. sessionStorage : propre à l'onglet,
// effacé à sa fermeture et dès que la commande est envoyée.
const DRAFT_KEY = 'jordy-checkout-draft'
const readDraft = (): Partial<Form> => { try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}') as Partial<Form> } catch { return {} } }
const clearDraft = () => { try { sessionStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ } }

// Dernière commande passée dans cet onglet : la page de remerciement reste affichée si la cliente
// revient de WhatsApp avec le bouton « retour ». « opened » évite de rouvrir WhatsApp une seconde fois.
type Placed = { number: string; total: number; paymentMethod: string; wa?: string; opened?: boolean }
const LAST_KEY = 'jordy-last-order'
const readLast = (): Placed | null => { try { return JSON.parse(sessionStorage.getItem(LAST_KEY) ?? 'null') as Placed | null } catch { return null } }
const saveLast = (p: Placed | null) => { try { if (p) sessionStorage.setItem(LAST_KEY, JSON.stringify(p)); else sessionStorage.removeItem(LAST_KEY) } catch { /* ignore */ } }
const WA_DELAY_MS = 2500

export default function Checkout() {
  const { t, loc, lang } = useLang()
  useSeo(t('Commande · JORDY Haircare', 'Checkout · JORDY Haircare'), t('Finalisez votre commande JORDY Haircare.', 'Complete your JORDY Haircare order.'))
  const c = useCart()
  const { settings, zones, whatsappLink } = useSettings()
  const [link, setLink] = useState<string | null>(null)
  // Panier non vide = nouvelle commande en cours : on n'affiche pas l'ancienne confirmation.
  const [placed, setPlacedState] = useState<Placed | null>(() => (c.lines.length ? null : readLast()))
  const setPlaced = (p: Placed | null) => { saveLast(p); setPlacedState(p) }
  const [sending, setSending] = useState(false)
  const [apiError, setApiError] = useState('')
  const schema = useMemo(() => makeSchema(t), [t])
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema), defaultValues: { method: 'delivery', city: 'Douala', payment: 'cod', ...readDraft() },
  })
  useEffect(() => {
    const sub = watch((v) => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v)) } catch { /* ignore */ } })
    return () => sub.unsubscribe()
  }, [watch])
  const method = watch('method'); const city = watch('city'); const payment = watch('payment')
  const PAY = lang === 'fr' ? PAY_FR : PAY_EN
  // Options réglées dans l'admin : moyens de paiement actifs, retrait, villes livrées.
  const payKeys = useMemo(() => (['cod', 'mtn', 'orange'] as const).filter((k) => settings.payments[k].enabled), [settings.payments])
  const pickupOn = settings.pickup.enabled
  useEffect(() => {
    if (zones.length && !zones.some((z) => z.city === city)) setValue('city', zones[0].city)
    if (payKeys.length && !payKeys.includes(payment)) setValue('payment', payKeys[0])
    if (!pickupOn && method === 'pickup') setValue('method', 'delivery')
  }, [zones, city, payKeys, payment, pickupOn, method, setValue])
  const fee = method === 'pickup' ? 0 : zones.find((z) => z.city === city)?.fee ?? 0
  const momo = payment === 'mtn' || payment === 'orange' ? settings.payments[payment] : null
  const total = c.subtotal - c.discount + fee

  // Après l'enregistrement, WhatsApp s'ouvre tout seul avec le récapitulatif : la boutique est
  // prévenue sans avoir à surveiller l'admin. Une seule fois par commande.
  useEffect(() => {
    if (!placed?.wa || placed.opened) return
    const id = setTimeout(() => { setPlaced({ ...placed, opened: true }); window.location.href = placed.wa! }, WA_DELAY_MS)
    return () => clearTimeout(id)
  }, [placed]) // eslint-disable-line react-hooks/exhaustive-deps

  // Message destiné à la boutique : toujours en français.
  const orderMessage = (v: Form, number?: string, finalTotal = total) => [
    number ? `Bonjour JORDY Haircare, je viens de passer la commande n° ${number} :` : 'Bonjour JORDY Haircare, je souhaite commander :',
    c.lines.map((l) => `• ${l.qty} × ${l.product.name} (${l.variant.label.fr}) : ${fcfa(l.variant.price * l.qty)}`).join('\n'),
    c.discount ? `Code ${c.code} : −${fcfa(c.discount)}` : '',
    `Livraison : ${v.method === 'pickup' ? 'retrait' : fcfa(fee)}`, `TOTAL : ${fcfa(finalTotal)}`, '',
    `Nom : ${v.fullName}`, `Téléphone : ${v.phone}`, v.email ? `E-mail : ${v.email}` : '',
    v.method === 'delivery' ? `Adresse : ${v.city}, ${v.quarter}, ${v.address}` : `Retrait (${v.city})`,
    `Paiement : ${PAY_FR[v.payment]}`, v.notes ? `Notes : ${v.notes}` : '',
  ].filter(Boolean).join('\n')

  if (placed) return (
    <div className="container-x max-w-xl py-20 text-center">
      <h1 className="text-4xl">{t('Merci, votre commande est enregistrée', 'Thank you, your order is placed')}</h1>
      <p className="mt-6 text-sm">{t('Numéro de commande', 'Order number')}</p>
      <p className="font-serif text-4xl text-forest">{placed.number}</p>
      <p className="mt-2">Total : <strong>{fcfa(placed.total)}</strong></p>
      {placed.wa && (
        <div className="mx-auto mt-6 max-w-md rounded-2xl bg-sand p-5">
          <p className="text-sm leading-6">
            {placed.opened
              ? t('Si le message n’est pas encore parti, envoyez-nous le récapitulatif sur WhatsApp pour que nous confirmions votre commande rapidement.', 'If the message has not been sent yet, send us the summary on WhatsApp so we can confirm your order quickly.')
              : t('Ouverture de WhatsApp… Envoyez-nous le message préparé pour que nous confirmions votre commande rapidement.', 'Opening WhatsApp… Send us the prepared message so we can confirm your order quickly.')}
          </p>
          <a href={placed.wa} onClick={() => setPlaced({ ...placed, opened: true })} className="btn-gold mt-4">{t('Envoyer sur WhatsApp', 'Send on WhatsApp')}</a>
        </div>
      )}
      <p className="mx-auto mt-6 max-w-md text-sm leading-6">
        {placed.paymentMethod === 'cod'
          ? t('Vous paierez à la réception. Nous vous contacterons pour confirmer la livraison.', 'You will pay on receipt. We will contact you to confirm the delivery.')
          : t('Nous vous contacterons pour vous indiquer comment régler par Mobile Money. Ne communiquez jamais votre code PIN. Votre commande reste en attente tant que le paiement n’est pas vérifié.', 'We will contact you with Mobile Money payment instructions. Never share your PIN. Your order stays pending until payment is verified.')}
      </p>
      <p className="mt-2 text-xs">{t('Conservez ce numéro pour suivre votre commande.', 'Keep this number to track your order.')}</p>
      <Link to="/boutique" onClick={() => saveLast(null)} className="btn-primary mt-8">{t('Continuer mes achats', 'Continue shopping')}</Link>
    </div>
  )

  if (c.lines.length === 0 && !link) return (
    <div className="container-x py-24 text-center"><h1 className="text-4xl">{t('Votre panier est vide', 'Your cart is empty')}</h1>
      <Link to="/boutique" className="btn-primary mt-6">{t('Voir la boutique', 'View the shop')}</Link></div>
  )

  const submitApi = async (v: Form) => {
    setSending(true); setApiError('')
    try {
      const r = await api<{ number: string; total: number; paymentMethod: string }>('/orders', {
        items: c.lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty })),
        customer: { fullName: v.fullName, email: v.email || undefined, phone: v.phone },
        delivery: { method: v.method, city: v.city, quarter: v.quarter || undefined, address: v.address || undefined, notes: v.notes || undefined },
        payment: { method: v.payment }, discountCode: c.code ?? undefined,
      })
      // Le message est construit avant de vider le panier ; total et numéro viennent du serveur.
      const wa = whatsappLink(orderMessage(v, r.number, r.total)) || undefined
      c.clear(); clearDraft(); setPlaced({ ...r, wa })
    } catch (e) { setApiError((e as Error).message) } finally { setSending(false) }
  }
  const onSubmit = (v: Form) => {
    if (API_URL) return void submitApi(v)
    setLink(whatsappLink(orderMessage(v)) || 'missing')
  }

  if (link) return (
    <div className="container-x max-w-xl py-20 text-center">
      <h1 className="text-4xl">{t('Dernière étape : envoyez votre commande', 'Last step: send your order')}</h1>
      {link === 'missing'
        ? <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">{t('Le numéro WhatsApp de la boutique n’est pas configuré (variable VITE_WHATSAPP_NUMBER). Votre commande n’a pas été envoyée.', 'The shop’s WhatsApp number is not configured (VITE_WHATSAPP_NUMBER). Your order was not sent.')}</p>
        : <>
          <p className="mt-4 text-sm leading-6">{t('Le message de commande est prêt. Envoyez-le sur WhatsApp pour que nous le confirmions avec vous. Votre commande n’est enregistrée qu’une fois ce message envoyé.', 'Your order message is ready. Send it on WhatsApp so we can confirm it with you. Your order is only recorded once this message is sent.')}</p>
          <a href={link} target="_blank" rel="noreferrer" className="btn-gold mt-6">{t('Envoyer sur WhatsApp', 'Send on WhatsApp')}</a>
          <button type="button" className="btn-outline ml-3 mt-6" onClick={() => { c.clear(); clearDraft(); setLink(null) }}>{t('J’ai envoyé, vider le panier', 'Sent, clear my cart')}</button></>}
      <p className="mt-6"><button type="button" className="text-sm underline" onClick={() => setLink(null)}>{t('Modifier ma commande', 'Edit my order')}</button></p>
    </div>
  )

  const Err = ({ k }: { k: keyof Form }) => errors[k] ? <p role="alert" className="field-error">{errors[k]?.message as string}</p> : null
  return (
    <div className="container-x py-12">
      <h1 className="text-5xl">{t('Finaliser ma commande', 'Complete my order')}</h1>
      {!API_URL && !settings.contact.whatsapp && <p role="note" className="mt-3 rounded-xl bg-gold-light/60 px-4 py-2 text-sm">{t('Configuration requise : VITE_WHATSAPP_NUMBER.', 'Configuration required: VITE_WHATSAPP_NUMBER.')}</p>}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <fieldset className="space-y-4"><legend className="mb-2 text-2xl text-forest">{t('Vos coordonnées', 'Your details')}</legend>
            <div><label className="label" htmlFor="fullName">{t('Nom complet', 'Full name')}</label><input id="fullName" className="field" autoComplete="name" aria-invalid={!!errors.fullName} {...register('fullName')} /><Err k="fullName" /></div>
            <div><label className="label" htmlFor="phone">{t('Téléphone', 'Phone')}</label><input id="phone" inputMode="tel" autoComplete="tel" className="field" placeholder="6 12 34 56 78" aria-invalid={!!errors.phone} {...register('phone')} /><Err k="phone" /></div>
            <div><label className="label" htmlFor="email">{t('E-mail (facultatif)', 'Email (optional)')}</label><input id="email" type="email" autoComplete="email" className="field" aria-invalid={!!errors.email} {...register('email')} /><Err k="email" /></div>
          </fieldset>
          <fieldset className="space-y-4"><legend className="mb-2 text-2xl text-forest">{t('Livraison', 'Delivery')}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([['delivery', t('Livraison', 'Delivery')], ...(pickupOn ? [['pickup', loc(settings.pickup.label) || t('Retrait', 'Pickup')]] : [])] as [Form['method'], string][]).map(([v, l]) => (
                <label key={v} className="flex cursor-pointer items-center gap-3 rounded-xl border border-bark/25 bg-white p-4 text-sm has-[:checked]:border-forest has-[:checked]:bg-forest-50"><input type="radio" value={v} className="accent-forest" {...register('method')} />{l}</label>))}
            </div>
            <div><label className="label" htmlFor="city">{t('Ville', 'City')}</label>
              <select id="city" className="field" {...register('city')}>{zones.map((z) => <option key={z.city} value={z.city}>{z.city}{method === 'delivery' ? ` · ${fcfa(z.fee)}` : ''}</option>)}</select></div>
            {method === 'pickup' && loc(settings.pickup.details) && <p className="whitespace-pre-line rounded-xl bg-white p-4 text-sm">{loc(settings.pickup.details)}</p>}
            {method === 'delivery' && <>
              <div><label className="label" htmlFor="quarter">{t('Quartier', 'Neighborhood')}</label><input id="quarter" className="field" aria-invalid={!!errors.quarter} {...register('quarter')} /><Err k="quarter" /></div>
              <div><label className="label" htmlFor="address">{t('Adresse et point de repère', 'Address and landmark')}</label><textarea id="address" rows={2} className="field" aria-invalid={!!errors.address} {...register('address')} /><Err k="address" /></div></>}
            <div><label className="label" htmlFor="notes">{t('Note pour la livraison (facultatif)', 'Delivery note (optional)')}</label><input id="notes" className="field" {...register('notes')} /></div>
          </fieldset>
          <fieldset className="space-y-3"><legend className="mb-2 text-2xl text-forest">{t('Paiement', 'Payment')}</legend>
            {payKeys.map((k) => (
              <label key={k} className="flex cursor-pointer items-center gap-3 rounded-xl border border-bark/25 bg-white p-4 text-sm has-[:checked]:border-forest has-[:checked]:bg-forest-50"><input type="radio" value={k} className="accent-forest" {...register('payment')} />{PAY[k]}</label>))}
            {momo?.number && <p className="rounded-xl bg-white p-4 text-sm">{t('Numéro', 'Number')} {PAY[payment]} : <strong>{momo.number}</strong>{momo.name ? ` (${momo.name})` : ''}</p>}
            {payment !== 'cod' && <p className="text-xs leading-5 text-bark/80">{t('Les instructions de paiement Mobile Money vous seront envoyées par WhatsApp après confirmation de la commande. Ne communiquez jamais votre code PIN.', 'Mobile Money payment instructions will be sent to you on WhatsApp after your order is confirmed. Never share your PIN.')}</p>}
          </fieldset>
        </div>
        <aside className="h-fit space-y-3 rounded-2xl bg-sand p-6 lg:sticky lg:top-24">
          <h2 className="text-2xl">{t('Récapitulatif', 'Summary')}</h2>
          <ul className="space-y-2 text-sm">{c.lines.map((l) => <li key={l.variantId} className="flex justify-between gap-3"><span>{l.qty} × {l.product.name} <span className="text-bark/70">({loc(l.variant.label)})</span></span><span>{fcfa(l.variant.price * l.qty)}</span></li>)}</ul>
          <p className="flex justify-between border-t border-bark/20 pt-3 text-sm"><span>{t('Sous-total', 'Subtotal')}</span><span>{fcfa(c.subtotal)}</span></p>
          {c.discount > 0 && <p className="flex justify-between text-sm text-forest"><span>{t('Code', 'Code')} {c.code}</span><span>−{fcfa(c.discount)}</span></p>}
          <p className="flex justify-between text-sm"><span>{t('Livraison', 'Delivery')}</span><span>{fee === 0 ? t('Gratuit', 'Free') : fcfa(fee)}</span></p>
          <p className="flex justify-between border-t border-bark/20 pt-3 text-lg font-medium"><span>Total</span><span>{fcfa(total)}</span></p>
          {apiError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{apiError}</p>}
          <button type="submit" className="btn-primary w-full" disabled={sending}>{sending ? t('Envoi en cours…', 'Sending…') : t('Confirmer ma commande', 'Place my order')}</button>
          {!API_URL && <p className="text-xs leading-5">{t('Serveur non configuré : la commande sera envoyée par WhatsApp (VITE_API_URL absent).', 'Server not configured: your order will be sent via WhatsApp (VITE_API_URL missing).')}</p>}
        </aside>
      </form>
    </div>
  )
}
