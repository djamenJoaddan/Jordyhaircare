// Tâches périodiques du serveur.
import { Order } from '../models'
import { release } from './orders'
import { getSettings } from './settings'

// Date limite : une commande en attente créée avant cette date est considérée comme abandonnée.
export function staleCutoff(now: Date, hours: number): Date | null {
  return hours > 0 ? new Date(now.getTime() - hours * 3_600_000) : null
}

// Annule les commandes restées « en attente » (jamais confirmées, paiement non reçu) au-delà du délai réglé
// dans l'admin, et rend leur stock. Une commande confirmée, en préparation ou payée n'est jamais touchée.
export async function cancelStaleOrders(now = new Date()): Promise<number> {
  const { orders } = await getSettings()
  const cutoff = staleCutoff(now, orders.autoCancelHours)
  if (!cutoff) return 0
  let n = 0
  for (;;) {
    // Mise à jour atomique : si l'admin confirme la commande au même moment, elle n'est pas annulée.
    const o = await Order.findOneAndUpdate(
      { status: 'pending', 'payment.status': 'pending', createdAt: { $lt: cutoff } },
      { $set: { status: 'cancelled', 'payment.status': 'cancelled' } },
      { returnDocument: 'after' },
    )
    if (!o) return n
    await release(o.items.map((i) => ({ productId: i.productId!, variantId: i.variantId!, qty: i.qty! })))
    n++
  }
}

export function startJobs() {
  const run = () => cancelStaleOrders().then((n) => { if (n) console.log(`${n} commande(s) en attente annulée(s) automatiquement.`) }).catch((e) => console.error('Annulation automatique :', e))
  run()
  return setInterval(run, 10 * 60_000) // toutes les 10 minutes
}
