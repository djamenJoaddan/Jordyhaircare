// Briques communes de l'administration.
// oxlint-disable react/only-export-components
import { useCallback, useEffect, useId, useState, type ReactNode } from 'react'
import type { L } from '../lib/i18n'
import { AuthError, adminApi } from './adminApi'

export type TT = (fr: string, en: string) => string

export function useLoad<T>(path: string) {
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
  return { data, setData, error, reload: useCallback(() => setTick((n) => n + 1), []) }
}

// Appel admin avec gestion commune : session expirée → déconnexion ; sinon message d'erreur.
export async function run(fn: () => Promise<unknown>, setMsg: (m: Msg) => void, ok: string): Promise<boolean> {
  try { await fn(); setMsg({ ok: true, text: ok }); return true } catch (e) {
    if (e instanceof AuthError) window.dispatchEvent(new Event('jordy-logout'))
    else setMsg({ ok: false, text: (e as Error).message })
    return false
  }
}

export type Msg = { ok: boolean; text: string } | null
export const Status = ({ m }: { m: Msg }) => (m ? <p role="status" className={`text-sm ${m.ok ? 'text-forest' : 'text-red-700'}`}>{m.text}</p> : null)
export const Err = ({ m }: { m: string }) => (m ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{m}</p> : null)
export const Card = ({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) => (
  <section className="rounded-2xl border border-bark/15 bg-white p-5"><h2 className="text-xl">{title}</h2>{hint && <p className="mt-1 text-xs text-bark/70">{hint}</p>}<div className="mt-3 space-y-3">{children}</div></section>
)

export function Text({ label, value, onChange, type = 'text', placeholder, hint, className = '' }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; hint?: string; className?: string }) {
  const id = useId()
  return <div className={className}><label className="label" htmlFor={id}>{label}</label><input id={id} type={type} className="field" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />{hint && <p className="mt-1 text-xs text-bark/70">{hint}</p>}</div>
}

export function Num({ label, value, onChange, min = 0, max, className = 'w-36' }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; className?: string }) {
  const id = useId()
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} type="number" min={min} max={max} className={`field ${className}`} value={value} onChange={(e) => { const n = Math.floor(Number(e.target.value) || 0); onChange(Math.max(min, max === undefined ? n : Math.min(max, n))) }} /></div>
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-forest" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>
}

// Texte bilingue : français et anglais côte à côte. rows > 1 → zone de texte.
export function LText({ label, value, onChange, rows = 1, hint }: { label: string; value: L; onChange: (v: L) => void; rows?: number; hint?: string }) {
  const id = useId()
  const field = (lang: 'fr' | 'en') => {
    const props = { id: `${id}-${lang}`, className: 'field', value: value[lang], onChange: (e: { target: { value: string } }) => onChange({ ...value, [lang]: e.target.value }) }
    return rows > 1 ? <textarea rows={rows} {...props} /> : <input {...props} />
  }
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid gap-2 md:grid-cols-2">
        <div><label className="text-xs text-bark/70" htmlFor={`${id}-fr`}>Français</label>{field('fr')}</div>
        <div><label className="text-xs text-bark/70" htmlFor={`${id}-en`}>English</label>{field('en')}</div>
      </div>
      {hint && <p className="mt-1 text-xs text-bark/70">{hint}</p>}
    </fieldset>
  )
}

// Bouton de suppression en deux temps (pas de fenêtre de confirmation du navigateur).
export function DeleteButton({ onConfirm, t, label }: { onConfirm: () => void; t: TT; label?: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => { if (!armed) return; const id = setTimeout(() => setArmed(false), 5000); return () => clearTimeout(id) }, [armed])
  return armed
    ? <button type="button" className="rounded-full bg-red-700 px-4 py-2 text-sm text-white" onClick={() => { setArmed(false); onConfirm() }}>{t('Confirmer la suppression', 'Confirm deletion')}</button>
    : <button type="button" className="rounded-full border border-red-700 px-4 py-2 text-sm text-red-700" onClick={() => setArmed(true)}>{label ?? t('Supprimer', 'Delete')}</button>
}

export const emptyL = (): L => ({ fr: '', en: '' })
export const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

// Réduit une photo dans le navigateur avant l'envoi (≈ 1200 px, WebP ou JPEG, ~150–250 Ko).
export async function shrinkImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Format accepté : JPEG, PNG ou WebP.')
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  const webp = canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp')
  const type = webp ? 'image/webp' : 'image/jpeg'
  let q = 0.82, url = canvas.toDataURL(type, q)
  while (url.length > 340_000 && q > 0.45) { q -= 0.1; url = canvas.toDataURL(type, q) } // ≈ 250 Ko maximum
  return url
}
