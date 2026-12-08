// Contenu éditable du site. Phase 3 : géré depuis le tableau de bord admin.
import type { L } from '../lib/i18n'
export const SITE = {
  name: 'JORDY Haircare',
  tagline: { fr: 'Créé par la nature et béni par Dieu', en: 'Created by nature and blessed by God' } as L,
  announcement: { fr: 'Livraison à Douala · Paiement à la livraison ou Mobile Money', en: 'Delivery in Douala · Pay on delivery or by Mobile Money' } as L,
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '') ?? '',
  email: (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) ?? '',
  instagram: (import.meta.env.VITE_INSTAGRAM_URL as string | undefined) ?? '',
  facebook: (import.meta.env.VITE_FACEBOOK_URL as string | undefined) ?? '',
  siteUrl: (import.meta.env.VITE_SITE_URL as string | undefined) ?? '',
}

export const whatsappLink = (text: string) =>
  SITE.whatsapp ? `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}` : ''

// Frais de livraison provisoires, à configurer. Phase 3 : tableau de bord admin.
export const DELIVERY = {
  pickup: { label: { fr: 'Retrait gratuit', en: 'Free pickup' } as L, fee: 0 },
  zones: [
    { city: 'Douala', fee: 1000, label: { fr: 'Douala', en: 'Douala' } as L },
    { city: 'Autre ville du Cameroun', fee: 2500, label: { fr: 'Autre ville du Cameroun', en: 'Other city in Cameroon' } as L },
  ],
}

// Code d'exemple pour tester le panier. À supprimer ou remplacer.
export const DISCOUNT_CODES: { code: string; percent: number }[] = [{ code: 'BIENVENUE10', percent: 10 }]

export const FAQ: { q: L; a: L }[] = [
  { q: { fr: 'Comment utiliser les produits ?', en: 'How do I use the products?' }, a: { fr: 'Chaque fiche produit contient un mode d’emploi. Les instructions définitives seront ajoutées par la marque.', en: 'Each product page has directions for use. The final instructions will be added by the brand.' } },
  { q: { fr: 'Le JORDY Hair Tea se boit-il ?', en: 'Is JORDY Hair Tea drinkable?' }, a: { fr: 'Non. C’est un soin capillaire à usage externe, à appliquer sur les cheveux.', en: 'No. It is an external-use hair treatment, to be applied to the hair.' } },
  { q: { fr: 'Comment passer commande ?', en: 'How do I place an order?' }, a: { fr: 'Ajoutez vos produits au panier, renseignez vos coordonnées de livraison et choisissez votre moyen de paiement.', en: 'Add your products to the cart, enter your delivery details and choose your payment method.' } },
  { q: { fr: 'Quels moyens de paiement ?', en: 'Which payment methods do you accept?' }, a: { fr: 'Paiement à la livraison, MTN Mobile Money et Orange Money. Les options actives sont confirmées lors de la commande.', en: 'Cash on delivery, MTN Mobile Money and Orange Money. Available options are confirmed when you order.' } },
  { q: { fr: 'Livrez-vous hors de Douala ?', en: 'Do you deliver outside Douala?' }, a: { fr: 'Les zones et frais de livraison sont en cours de configuration par la marque.', en: 'Delivery areas and fees are being set up by the brand.' } },
  { q: { fr: 'Retours et échanges ?', en: 'Returns and exchanges?' }, a: { fr: 'La politique de retour sera publiée une fois validée par la marque.', en: 'The returns policy will be published once approved by the brand.' } },
  { q: { fr: 'Comment suivre ma commande ?', en: 'How do I track my order?' }, a: { fr: 'Contactez-nous sur WhatsApp avec votre numéro de commande.', en: 'Contact us on WhatsApp with your order number.' } },
]
