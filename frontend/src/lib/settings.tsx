// Réglages de la boutique : chargés depuis le serveur (modifiables dans l'admin).
// Sans serveur (mode WhatsApp), ou tant qu'ils ne sont pas chargés, les valeurs de data/site.ts s'appliquent.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { API_URL, api } from './api'
import { DELIVERY, FAQ, SITE } from '../data/site'
import type { L } from './i18n'

export interface ShopSettings {
  shop: { name: string; tagline: L; announcement: L }
  contact: { whatsapp: string; email: string; instagram: string; facebook: string; tiktok: string }
  pickup: { enabled: boolean; label: L; details: L }
  payments: { cod: { enabled: boolean }; mtn: { enabled: boolean; number: string; name: string }; orange: { enabled: boolean; number: string; name: string } }
  content: {
    heroTitle: L; heroText: L; vision: L
    about: { story: L; mission: L; vision: L; values: L }
    faq: { q: L; a: L }[]
    legal: { conditions: L; confidentialite: L; livraison: L; retours: L }
  }
  orders: { autoCancelHours: number }
}
export interface Zone { city: string; fee: number }

const E: L = { fr: '', en: '' }
const FALLBACK: ShopSettings = {
  shop: { name: SITE.name, tagline: SITE.tagline, announcement: SITE.announcement },
  contact: { whatsapp: SITE.whatsapp, email: SITE.email, instagram: SITE.instagram, facebook: SITE.facebook, tiktok: '' },
  pickup: { enabled: true, label: DELIVERY.pickup.label, details: E },
  payments: { cod: { enabled: true }, mtn: { enabled: true, number: '', name: '' }, orange: { enabled: true, number: '', name: '' } },
  content: {
    heroTitle: { fr: 'Des soins capillaires nés de la nature.', en: 'Hair care born from nature.' },
    heroText: { fr: 'Une huile, un thé capillaire et une crème : la gamme JORDY Haircare, livrée chez vous à Douala.', en: 'An oil, a hair tea and a cream: the JORDY Haircare range, delivered to you in Douala.' },
    vision: E, about: { story: E, mission: E, vision: E, values: E }, faq: FAQ,
    legal: { conditions: E, confidentialite: E, livraison: E, retours: E },
  },
  orders: { autoCancelHours: 0 },
}
const FALLBACK_ZONES: Zone[] = DELIVERY.zones.map((z) => ({ city: z.city, fee: z.fee }))

interface Ctx { settings: ShopSettings; zones: Zone[]; loaded: boolean; whatsappLink: (text: string) => string; reload: () => void }
const SettingsCtx = createContext<Ctx | null>(null)

// Un champ de contact laissé vide dans l'admin reprend la valeur de configuration du site (variables VITE_*).
const withEnvContact = (s: ShopSettings): ShopSettings => ({
  ...s, contact: Object.fromEntries(Object.entries(s.contact).map(([k, v]) => [k, v || (FALLBACK.contact as Record<string, string>)[k] || ''])) as ShopSettings['contact'],
})

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(FALLBACK)
  const [zones, setZones] = useState(FALLBACK_ZONES)
  const [loaded, setLoaded] = useState(!API_URL)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!API_URL) return
    let alive = true
    Promise.all([api<ShopSettings>('/settings'), api<Zone[]>('/delivery-zones')])
      .then(([s, z]) => { if (alive) { setSettings(withEnvContact(s)); setZones(z) } })
      .catch(() => { /* serveur injoignable : valeurs par défaut */ })
      .finally(() => alive && setLoaded(true))
    return () => { alive = false }
  }, [tick])
  const value = useMemo<Ctx>(() => ({
    settings, zones, loaded, reload: () => setTick((n) => n + 1),
    // wa.me n'accepte que des chiffres : « +237 6 58… » saisi dans l'admin devient « 2376 58… ».
    whatsappLink: (text) => {
      const n = settings.contact.whatsapp.replace(/\D/g, '')
      return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''
    },
  }), [settings, zones, loaded])
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useSettings() {
  const c = useContext(SettingsCtx)
  if (!c) throw new Error('useSettings doit être utilisé dans SettingsProvider')
  return c
}

// Texte long saisi dans l'admin : paragraphes séparés par une ligne vide.
export function RichText({ text, className }: { text: string; className?: string }) {
  return <>{text.split(/\n\s*\n/).map((p, i) => <p key={i} className={`whitespace-pre-line ${className ?? ''}`}>{p.trim()}</p>)}</>
}
