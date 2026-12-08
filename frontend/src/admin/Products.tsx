// Administration des produits : création, modification complète, photos, suppression.
import { useMemo, useState } from 'react'
import { assetUrl } from '../lib/api'
import { fcfa } from '../lib/format'
import { useLang, type L } from '../lib/i18n'
import { useProductCatalog } from '../lib/productCatalog'
import { adminApi } from './adminApi'
import { Card, Check, DeleteButton, Err, LText, Num, Status, Text, emptyL, run, shrinkImage, slugify, useLoad, type Msg, type TT } from './ui'

interface Variant { id: string; label: L; price: number; stock: number }
export interface AProduct {
  id: string; slug: string; name: string; category: string; categoryLabel: L; short: L; description: L
  salePrice?: number | null; images: string[]; variants: Variant[]; benefits: L[]
  ingredients: L; directions: L; hairTypes: L; featured: boolean; published: boolean; seoTitle: L; seoDescription: L
}
const blank = (): AProduct => ({
  id: '', slug: '', name: '', category: '', categoryLabel: emptyL(), short: emptyL(), description: emptyL(), salePrice: null, images: [],
  variants: [{ id: 'standard', label: { fr: 'Format unique', en: 'Single size' }, price: 0, stock: 0 }], benefits: [],
  ingredients: emptyL(), directions: emptyL(), hairTypes: emptyL(), featured: false, published: false, seoTitle: emptyL(), seoDescription: emptyL(),
})
// Champs envoyés au serveur (sans l'identifiant ni les champs techniques).
const L0 = (l?: L) => ({ fr: l?.fr ?? '', en: l?.en ?? '' })
const payload = (p: AProduct) => ({
  name: p.name.trim(), slug: p.slug, category: p.category.trim().toLowerCase(), categoryLabel: L0(p.categoryLabel), short: L0(p.short), description: L0(p.description),
  salePrice: p.variants.length === 1 && p.salePrice ? p.salePrice : null, images: p.images,
  variants: p.variants.map((v) => ({ id: v.id, label: L0(v.label), price: v.price, stock: v.stock })),
  benefits: p.benefits.map(L0).filter((b) => b.fr || b.en), ingredients: L0(p.ingredients), directions: L0(p.directions), hairTypes: L0(p.hairTypes),
  featured: p.featured, published: p.published, seoTitle: L0(p.seoTitle), seoDescription: L0(p.seoDescription),
})

export function Products() {
  const { t, loc } = useLang()
  const { data, error, reload } = useLoad<AProduct[]>('/admin/products')
  const { refresh } = useProductCatalog()
  const [editing, setEditing] = useState<string | null>(null) // id, ou « new »
  const done = () => { reload(); refresh() }
  if (error) return <Err m={error} />
  if (!data) return <p>…</p>
  const cats = [...new Map(data.map((p) => [p.category, p.categoryLabel])).entries()]
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">{t('Produits', 'Products')}</h1>
        {editing !== 'new' && <button type="button" className="btn-primary" onClick={() => setEditing('new')}>{t('+ Nouveau produit', '+ New product')}</button>}
      </div>
      {editing === 'new' && <Editor initial={blank()} isNew cats={cats} t={t} onClose={() => setEditing(null)} onSaved={(id) => { done(); setEditing(id) }} />}
      {data.map((p) => editing === p.id
        ? <Editor key={p.id} initial={p} cats={cats} t={t} onClose={() => setEditing(null)} onSaved={done} onDeleted={() => { setEditing(null); done() }} />
        : (
          <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-bark/15 bg-white p-4">
            <div className="h-16 w-14 overflow-hidden rounded-lg bg-sand">{p.images[0] && <img src={assetUrl(p.images[0])} alt="" className="h-full w-full object-cover" />}</div>
            <div className="min-w-40 flex-1">
              <p className="font-medium text-forest">{p.name}</p>
              <p className="text-xs text-bark/70">{loc(p.categoryLabel) || p.category} · {p.variants.map((v) => `${loc(v.label)} ${fcfa(v.price)} (stock ${v.stock})`).join(' · ')}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs ${p.published ? 'bg-forest-100' : 'bg-gold-light/60'}`}>{p.published ? t('Publié', 'Published') : t('Masqué', 'Hidden')}</span>
            <button type="button" className="btn-outline" onClick={() => setEditing(p.id)}>{t('Modifier', 'Edit')}</button>
          </div>
        ))}
    </>
  )
}

function Editor({ initial, isNew, cats, t, onClose, onSaved, onDeleted }: { initial: AProduct; isNew?: boolean; cats: [string, L][]; t: TT; onClose: () => void; onSaved: (id: string) => void; onDeleted?: () => void }) {
  const [p, setP] = useState<AProduct>({ ...blank(), ...initial, salePrice: initial.salePrice ?? null })
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof AProduct>(k: K, v: AProduct[K]) => setP((x) => ({ ...x, [k]: v }))
  const setVar = (i: number, v: Partial<Variant>) => set('variants', p.variants.map((x, j) => (j === i ? { ...x, ...v } : x)))
  const slugAuto = isNew && (p.slug === '' || p.slug === slugify(initial.name))
  const listId = useMemo(() => `cats-${initial.id || 'new'}`, [initial.id])

  const save = async () => {
    setBusy(true)
    let id = p.id
    const ok = await run(async () => {
      if (isNew) id = (await adminApi<AProduct>('POST', '/admin/products', payload(p))).id
      else await adminApi('PATCH', `/admin/products/${p.id}`, payload(p))
    }, setMsg, isNew ? t('Produit créé. Vous pouvez maintenant ajouter ses photos.', 'Product created. You can now add its photos.') : t('Enregistré.', 'Saved.'))
    setBusy(false)
    if (ok) onSaved(id)
  }
  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    for (const f of Array.from(files)) {
      const ok = await run(async () => {
        const data = await shrinkImage(f)
        const r = await adminApi<{ url: string }>('POST', `/admin/products/${p.id}/images`, { data })
        setP((x) => ({ ...x, images: [...x.images, r.url] }))
      }, setMsg, t('Photo ajoutée.', 'Photo added.'))
      if (!ok) break
    }
    setBusy(false); onSaved(p.id)
  }
  // Ordre et retrait des photos : enregistrés immédiatement (une photo retirée est supprimée du serveur).
  const saveImages = (images: string[]) => {
    setP((x) => ({ ...x, images }))
    void run(() => adminApi('PATCH', `/admin/products/${p.id}`, { images }), setMsg, t('Photos mises à jour.', 'Photos updated.')).then((ok) => ok && onSaved(p.id))
  }
  const move = (i: number, d: -1 | 1) => { const a = [...p.images]; [a[i], a[i + d]] = [a[i + d], a[i]]; saveImages(a) }

  return (
    <Card title={isNew ? t('Nouveau produit', 'New product') : p.name}>
      <div className="grid gap-3 md:grid-cols-2">
        <Text label={t('Nom du produit', 'Product name')} value={p.name} onChange={(v) => setP((x) => ({ ...x, name: v, ...(slugAuto ? { slug: slugify(v) } : {}) }))} />
        <Text label={t('Adresse de la page (slug)', 'Page address (slug)')} value={p.slug} onChange={(v) => set('slug', slugify(v))} hint={`/produit/${p.slug || '…'}`} />
        <div>
          <label className="label" htmlFor={`${listId}-in`}>{t('Catégorie (code)', 'Category (code)')}</label>
          <input id={`${listId}-in`} list={listId} className="field" value={p.category} placeholder="huile, the, creme…" onChange={(e) => {
            const v = slugify(e.target.value); const known = cats.find(([k]) => k === v)
            setP((x) => ({ ...x, category: v, ...(known && !x.categoryLabel.fr ? { categoryLabel: known[1] } : {}) }))
          }} />
          <datalist id={listId}>{cats.map(([k]) => <option key={k} value={k} />)}</datalist>
        </div>
      </div>
      <LText label={t('Nom de la catégorie affiché', 'Displayed category name')} value={p.categoryLabel} onChange={(v) => set('categoryLabel', v)} />
      <LText label={t('Accroche courte', 'Short tagline')} value={p.short} onChange={(v) => set('short', v)} />
      <LText label="Description" value={p.description} onChange={(v) => set('description', v)} rows={4} />

      <fieldset className="rounded-xl bg-sand/60 p-4">
        <legend className="label">{t('Formats, prix et stock', 'Sizes, prices and stock')}</legend>
        {p.variants.map((v, i) => (
          <div key={i} className="mb-3 flex flex-wrap items-end gap-3 border-b border-bark/10 pb-3">
            <Text className="w-28" label={t('Code', 'Code')} value={v.id} onChange={(x) => setVar(i, { id: x.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) })} />
            <Text className="w-36" label={t('Libellé (FR)', 'Label (FR)')} value={v.label.fr} onChange={(x) => setVar(i, { label: { ...v.label, fr: x } })} />
            <Text className="w-36" label={t('Libellé (EN)', 'Label (EN)')} value={v.label.en} onChange={(x) => setVar(i, { label: { ...v.label, en: x } })} />
            <Num label={t('Prix (FCFA)', 'Price (FCFA)')} value={v.price} onChange={(x) => setVar(i, { price: x })} className="w-32" />
            <Num label="Stock" value={v.stock} onChange={(x) => setVar(i, { stock: x })} className="w-24" />
            {p.variants.length > 1 && <button type="button" className="pb-3 text-sm text-red-700 underline" onClick={() => set('variants', p.variants.filter((_, j) => j !== i))}>{t('Retirer', 'Remove')}</button>}
          </div>))}
        <button type="button" className="btn-outline" onClick={() => set('variants', [...p.variants, { id: `f${p.variants.length + 1}`, label: emptyL(), price: 0, stock: 0 }])}>{t('+ Ajouter un format', '+ Add a size')}</button>
        {p.variants.length === 1 && <div className="mt-3"><Num label={t('Prix promo (0 = aucune)', 'Sale price (0 = none)')} value={p.salePrice ?? 0} onChange={(x) => set('salePrice', x || null)} /></div>}
      </fieldset>

      <fieldset>
        <legend className="label">{t('Bienfaits (un par ligne)', 'Benefits (one per line)')}</legend>
        {p.benefits.map((b, i) => (
          <div key={i} className="mb-2 flex items-start gap-2">
            <div className="flex-1"><LText label={`${i + 1}`} value={b} onChange={(v) => set('benefits', p.benefits.map((x, j) => (j === i ? v : x)))} /></div>
            <button type="button" className="mt-6 text-sm text-red-700 underline" onClick={() => set('benefits', p.benefits.filter((_, j) => j !== i))}>{t('Retirer', 'Remove')}</button>
          </div>))}
        {p.benefits.length < 12 && <button type="button" className="btn-outline" onClick={() => set('benefits', [...p.benefits, emptyL()])}>{t('+ Ajouter un bienfait', '+ Add a benefit')}</button>}
      </fieldset>
      <LText label={t('Mode d’emploi', 'Directions for use')} value={p.directions} onChange={(v) => set('directions', v)} rows={3} />
      <LText label={t('Ingrédients', 'Ingredients')} value={p.ingredients} onChange={(v) => set('ingredients', v)} rows={3} />
      <LText label={t('Types de cheveux', 'Hair types')} value={p.hairTypes} onChange={(v) => set('hairTypes', v)} />
      <details className="rounded-xl border border-bark/15 p-3">
        <summary className="cursor-pointer text-sm font-medium">{t('Référencement Google (facultatif)', 'Google search listing (optional)')}</summary>
        <div className="mt-3 space-y-3">
          <LText label={t('Titre de la page', 'Page title')} value={p.seoTitle} onChange={(v) => set('seoTitle', v)} />
          <LText label={t('Description pour Google', 'Description for Google')} value={p.seoDescription} onChange={(v) => set('seoDescription', v)} rows={2} />
        </div>
      </details>

      <fieldset className="rounded-xl bg-sand/60 p-4">
        <legend className="label">Photos</legend>
        {isNew ? <p className="text-sm">{t('Enregistrez d’abord le produit, puis ajoutez ses photos.', 'Save the product first, then add its photos.')}</p> : <>
          <div className="flex flex-wrap gap-3">
            {p.images.map((u, i) => (
              <div key={u} className="w-28 text-center">
                <img src={assetUrl(u)} alt={`${p.name} ${i + 1}`} className="h-32 w-28 rounded-lg object-cover" />
                <div className="mt-1 flex justify-center gap-2 text-sm">
                  <button type="button" disabled={i === 0 || busy} aria-label={t('Avancer', 'Move left')} onClick={() => move(i, -1)}>◀</button>
                  <button type="button" disabled={busy} className="text-red-700 underline" onClick={() => saveImages(p.images.filter((x) => x !== u))}>{t('Retirer', 'Remove')}</button>
                  <button type="button" disabled={i === p.images.length - 1 || busy} aria-label={t('Reculer', 'Move right')} onClick={() => move(i, 1)}>▶</button>
                </div>
              </div>))}
          </div>
          {p.images.length < 8 && <label className="btn-outline mt-3 inline-flex cursor-pointer">{busy ? '…' : t('+ Ajouter des photos', '+ Add photos')}<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={(e) => { void upload(e.target.files); e.target.value = '' }} /></label>}
          <p className="mt-2 text-xs text-bark/70">{t('La première photo est l’image principale. Les photos sont réduites automatiquement avant l’envoi (8 maximum).', 'The first photo is the main image. Photos are resized automatically before upload (8 maximum).')}</p>
        </>}
      </fieldset>

      <div className="flex flex-wrap gap-4">
        <Check label={t('Publié (visible sur le site)', 'Published (visible on the site)')} checked={p.published} onChange={(v) => set('published', v)} />
        <Check label={t('Mis en avant sur l’accueil', 'Featured on the home page')} checked={p.featured} onChange={(v) => set('featured', v)} />
      </div>
      <Status m={msg} />
      <div className="flex flex-wrap items-center gap-3 border-t border-bark/15 pt-4">
        <button type="button" className="btn-primary" disabled={busy || p.name.trim().length < 2 || !p.slug || !p.category} onClick={() => void save()}>{busy ? '…' : isNew ? t('Créer le produit', 'Create product') : t('Enregistrer', 'Save')}</button>
        <button type="button" className="btn-outline" onClick={onClose}>{t('Fermer', 'Close')}</button>
        {!isNew && onDeleted && <span className="ml-auto"><DeleteButton t={t} label={t('Supprimer le produit', 'Delete product')} onConfirm={() => void run(() => adminApi('DELETE', `/admin/products/${p.id}`), setMsg, '').then((ok) => ok && onDeleted())} /></span>}
      </div>
    </Card>
  )
}
