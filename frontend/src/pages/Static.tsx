import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { API_URL, api } from '../lib/api'
import { RichText, useSettings } from '../lib/settings'
import { useLang } from '../lib/i18n'
import { useSeo } from '../lib/seo'

export function NotFoundPage() {
  const { t } = useLang()
  useSeo(t('Page introuvable · JORDY Haircare', 'Page not found · JORDY Haircare'), t('Cette page n’existe pas.', 'This page does not exist.'))
  return <div className="container-x py-24 text-center"><h1 className="text-5xl">{t('Page introuvable', 'Page not found')}</h1>
    <p className="mt-3 text-sm">{t('Le lien est peut-être incorrect ou la page a été déplacée.', 'The link may be wrong or the page may have moved.')}</p><Link to="/boutique" className="btn-primary mt-6">{t('Aller à la boutique', 'Go to the shop')}</Link></div>
}

export function About() {
  const { t, loc } = useLang()
  const { settings: S } = useSettings()
  useSeo(t('Notre histoire · JORDY Haircare', 'Our story · JORDY Haircare'), t('La vision, la mission et les valeurs de JORDY Haircare.', 'The vision, mission and values of JORDY Haircare.'))
  const a = S.content.about
  const parts: [string, string][] = [['', loc(a.story)], ['Mission', loc(a.mission)], ['Vision', loc(a.vision)], [t('Valeurs', 'Values'), loc(a.values)]]
  const filled = parts.filter(([, txt]) => txt)
  return (
    <div className="container-x max-w-3xl py-14 prose-j">
      <h1 className="text-5xl">{t('Notre histoire', 'Our story')}</h1>
      <p className="mt-6 font-serif text-2xl italic text-forest">{loc(S.shop.tagline)}</p>
      {filled.length === 0
        ? <p>{t('Texte à fournir par la marque.', 'Text to be provided by the brand.')}</p>
        : filled.map(([title, txt]) => <section key={title || 'story'}>{title && <h2>{title}</h2>}<RichText text={txt} /></section>)}
      <Link to="/boutique" className="btn-primary mt-6">{t('Découvrir la boutique', 'Discover the shop')}</Link>
    </div>
  )
}

export function Faq() {
  const { t, loc } = useLang()
  useSeo(t('FAQ · JORDY Haircare', 'FAQ · JORDY Haircare'), t('Réponses sur l’utilisation, la commande, le paiement et la livraison.', 'Answers about usage, ordering, payment and delivery.'))
  const { settings: S } = useSettings()
  return (
    <div className="container-x max-w-3xl py-14">
      <h1 className="text-5xl">{t('Questions fréquentes', 'Frequently asked questions')}</h1>
      <div className="mt-8 divide-y divide-bark/15 rounded-2xl bg-white px-6">
        {S.content.faq.map((f, i) => <details key={i} className="py-4"><summary className="cursor-pointer font-medium text-forest">{loc(f.q)}</summary><p className="mt-2 whitespace-pre-line text-sm leading-6">{loc(f.a)}</p></details>)}
      </div>
    </div>
  )
}

interface C { name: string; phone?: string; message: string }
export function Contact() {
  const { t } = useLang()
  useSeo(t('Contact · JORDY Haircare', 'Contact · JORDY Haircare'), t('Contactez JORDY Haircare par WhatsApp ou e-mail.', 'Contact JORDY Haircare by WhatsApp or email.'))
  const { settings: S, whatsappLink } = useSettings()
  const email = S.contact.email
  const { register, handleSubmit, reset, formState: { errors } } = useForm<C>()
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null)
  const mail = (v: C) => { window.location.assign(`mailto:${email}?subject=${encodeURIComponent('Message de ' + v.name)}&body=${encodeURIComponent(v.message + '\n\n' + (v.phone ?? ''))}`) }
  const send = async (v: C) => {
    if (!API_URL) return mail(v)
    setState(null)
    try { await api('/contact', { name: v.name, phone: v.phone || undefined, message: v.message }); setState({ ok: true, text: t('Message envoyé. Nous vous répondrons rapidement.', 'Message sent. We will reply shortly.') }); reset() }
    catch (e) { setState({ ok: false, text: (e as Error).message }) }
  }
  const wa = whatsappLink('Bonjour JORDY Haircare, ')
  return (
    <div className="container-x max-w-2xl py-14">
      <h1 className="text-5xl">{t('Nous contacter', 'Contact us')}</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        {wa ? <a className="btn-gold" href={wa} target="_blank" rel="noreferrer">{t('Écrire sur WhatsApp', 'Message us on WhatsApp')}</a> : <p className="text-sm">{t('WhatsApp : à configurer (VITE_WHATSAPP_NUMBER).', 'WhatsApp: to configure (VITE_WHATSAPP_NUMBER).')}</p>}
        {email && <a className="btn-outline" href={`mailto:${email}`}>{email}</a>}
      </div>
      {email || API_URL ? (
        <form onSubmit={handleSubmit(send)} className="mt-10 space-y-4" noValidate>
          {!API_URL && <p className="text-xs">{t('Ce formulaire ouvre votre application de messagerie (serveur non configuré).', 'This form opens your email app (server not configured).')}</p>}
          <div><label className="label" htmlFor="name">{t('Nom', 'Name')}</label><input id="name" className="field" {...register('name', { required: t('Indiquez votre nom.', 'Enter your name.') })} />{errors.name && <p role="alert" className="field-error">{errors.name.message}</p>}</div>
          <div><label className="label" htmlFor="cphone">{t('Téléphone (facultatif)', 'Phone (optional)')}</label><input id="cphone" className="field" {...register('phone')} /></div>
          <div><label className="label" htmlFor="message">Message</label><textarea id="message" rows={5} className="field" {...register('message', { required: t('Écrivez votre message.', 'Write your message.') })} />{errors.message && <p role="alert" className="field-error">{errors.message.message}</p>}</div>
          <button className="btn-primary" type="submit">{API_URL ? t('Envoyer le message', 'Send message') : t('Ouvrir mon e-mail', 'Open my email')}</button>
          {state && <p role="status" className={`text-sm ${state.ok ? 'text-forest' : 'text-red-700'}`}>{state.text}</p>}
        </form>
      ) : <p className="mt-10 rounded-xl bg-sand p-4 text-sm">{t('Le formulaire sera disponible dès que l’adresse e-mail de contact est configurée (VITE_CONTACT_EMAIL).', 'The form will be available once the contact email is configured (VITE_CONTACT_EMAIL).')}</p>}
    </div>
  )
}

const LEGAL = {
  confidentialite: { fr: 'Politique de confidentialité', en: 'Privacy policy' },
  conditions: { fr: 'Conditions générales de vente', en: 'Terms and conditions' },
  livraison: { fr: 'Livraison', en: 'Delivery' },
  retours: { fr: 'Retours et remboursements', en: 'Returns and refunds' },
}
export function Legal({ page }: { page: keyof typeof LEGAL }) {
  const { t, loc } = useLang()
  const { settings: S } = useSettings()
  const title = loc(LEGAL[page])
  const body = loc(S.content.legal[page])
  useSeo(`${title} · JORDY Haircare`, `${title} JORDY Haircare.`)
  return (
    <div className="container-x max-w-3xl py-14 prose-j">
      <h1 className="text-5xl">{title}</h1>
      {body ? <div className="mt-6"><RichText text={body} /></div> : <p className="mt-6 rounded-xl bg-gold-light/60 p-4 text-sm">{t('Page à compléter. Le contenu doit être rédigé par la marque et vérifié avant publication : il n’a pas fait l’objet d’une relecture juridique.', 'Page to be completed. The content must be written by the brand and reviewed before publication: it has not been legally reviewed.')}</p>}
    </div>
  )
}
