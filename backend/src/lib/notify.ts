// Alerte e-mail à chaque nouvelle commande. Le compte d'envoi (SMTP) se règle dans .env ; le destinataire, dans l'admin.
// Sans SMTP ou sans destinataire, rien n'est envoyé : la commande est enregistrée normalement.
import nodemailer, { type Transporter } from 'nodemailer'
import { config } from '../config'
import { getSettings } from './settings'

interface OrderLike {
  number: string; total?: number | null; createdAt?: Date
  customer?: { fullName?: string | null; phone?: string | null } | null
  delivery?: { method?: string | null; city?: string | null; quarter?: string | null; address?: string | null } | null
  payment?: { method?: string | null } | null
  items: { name?: string | null; variantLabel?: string | null; qty?: number | null; unitPrice?: number | null }[]
}

let transporter: Transporter | null | undefined
function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter
  transporter = config.SMTP_HOST && config.SMTP_USER && config.SMTP_PASS
    ? nodemailer.createTransport({ host: config.SMTP_HOST, port: config.SMTP_PORT, secure: config.SMTP_PORT === 465, auth: { user: config.SMTP_USER, pass: config.SMTP_PASS } })
    : null
  return transporter
}

const fcfa = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} FCFA`
const PAY: Record<string, string> = { cod: 'Paiement à la livraison', mtn: 'MTN Mobile Money', orange: 'Orange Money' }

export function orderAlertText(o: OrderLike): { subject: string; text: string } {
  const d = o.delivery ?? {}
  const lines = o.items.map((i) => `• ${i.qty} × ${i.name} (${i.variantLabel}) : ${fcfa((i.unitPrice ?? 0) * (i.qty ?? 0))}`)
  return {
    subject: `Nouvelle commande ${o.number} · ${fcfa(o.total ?? 0)}`,
    text: [
      `Nouvelle commande ${o.number}`, '', ...lines, '', `TOTAL : ${fcfa(o.total ?? 0)}`, '',
      `Client : ${o.customer?.fullName ?? ''} · ${o.customer?.phone ?? ''}`,
      d.method === 'pickup' ? `Retrait (${d.city ?? ''})` : `Livraison : ${[d.city, d.quarter, d.address].filter(Boolean).join(', ')}`,
      `Paiement : ${PAY[o.payment?.method ?? ''] ?? o.payment?.method ?? ''}`, '',
      'Gérez la commande dans l’administration du site (/admin/commandes).',
    ].join('\n'),
  }
}

// Ne lève jamais d'erreur : un problème d'e-mail ne doit pas faire échouer une commande.
export async function sendOrderAlert(o: OrderLike): Promise<boolean> {
  try {
    const to = (await getSettings()).orders.alertEmail
    const t = getTransporter()
    if (!to || !t) return false
    const { subject, text } = orderAlertText(o)
    await t.sendMail({ from: config.SMTP_FROM || config.SMTP_USER, to, subject, text })
    return true
  } catch (e) {
    console.error('Alerte de commande non envoyée :', e)
    return false
  }
}
