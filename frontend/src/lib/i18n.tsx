import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'fr' | 'en'
export interface L { fr: string; en: string }
const KEY = 'jordy-lang'

function initial(): Lang {
  try { const s = localStorage.getItem(KEY); if (s === 'fr' || s === 'en') return s } catch { /* ignore */ }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'fr'
}

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (fr: string, en: string) => string; loc: (l: L) => string }
const LangCtx = createContext<Ctx | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial)
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const value = useMemo<Ctx>(() => ({
    lang,
    setLang: (l) => { setLangState(l); try { localStorage.setItem(KEY, l) } catch { /* ignore */ } },
    t: (fr, en) => (lang === 'fr' ? fr : en),
    loc: (l) => l[lang],
  }), [lang])
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

// Le hook vit avec son contexte : le seul effet est un rechargement complet en développement.
// oxlint-disable-next-line react/only-export-components
export function useLang() {
  const c = useContext(LangCtx)
  if (!c) throw new Error('useLang doit être utilisé dans LangProvider')
  return c
}
