import { useMemo, useState } from 'react'
import { minPrice, PRICES_ARE_PLACEHOLDERS, type Product } from '../data/products'
import { useProductCatalog } from '../lib/productCatalog'
import { useLang } from '../lib/i18n'
import { useSeo } from '../lib/seo'
import ProductCard from '../components/ProductCard'
import QuickView from '../components/QuickView'

export default function Shop() {
  const { t, loc } = useLang()
  useSeo(t('Boutique · JORDY Haircare', 'Shop · JORDY Haircare'), t('Huile, thé et crème capillaires JORDY Haircare. Prix en FCFA, livraison à Douala.', 'JORDY Haircare hair oil, hair tea and hair cream. Prices in FCFA, delivery in Douala.'))
  const { products: all } = useProductCatalog()
  const [cat, setCat] = useState('all')
  const [inStock, setInStock] = useState(false)
  const [sort, setSort] = useState('featured')
  const [quick, setQuick] = useState<Product | null>(null)
  const max = Math.max(...all.map((p) => p.salePrice ?? Math.max(...p.variants.map((v) => v.price))))
  const [maxPrice, setMaxPrice] = useState(max)
  // Catégories présentes dans le catalogue (de nouvelles peuvent être créées dans l'admin).
  const cats = useMemo(() => [...new Map(all.map((p) => [p.category, p.categoryLabel])).entries()], [all])

  const list = useMemo(() => {
    const price = (p: Product) => p.salePrice ?? minPrice(p)
    let r = all.filter((p) => (cat === 'all' || p.category === cat) && (!inStock || p.variants.some((v) => v.stock > 0)) && price(p) <= maxPrice)
    if (sort === 'asc') r = [...r].sort((a, b) => price(a) - price(b))
    if (sort === 'desc') r = [...r].sort((a, b) => price(b) - price(a))
    if (sort === 'featured') r = [...r].sort((a, b) => Number(b.featured) - Number(a.featured))
    return r
  }, [all, cat, inStock, sort, maxPrice])

  const reset = () => { setCat('all'); setInStock(false); setMaxPrice(max) }
  return (
    <div className="container-x py-12">
      <h1 className="text-5xl">{t('Boutique', 'Shop')}</h1>
      {PRICES_ARE_PLACEHOLDERS && <p role="note" className="mt-3 rounded-xl bg-gold-light/60 px-4 py-2 text-sm">{t('Prix provisoires : à confirmer avant la mise en ligne.', 'Provisional prices: to be confirmed before launch.')}</p>}
      <div className="mt-8 flex flex-wrap items-end gap-4 rounded-2xl bg-sand p-4">
        <div><label className="label" htmlFor="cat">{t('Type de soin', 'Treatment type')}</label>
          <select id="cat" className="field" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="all">{t('Tous', 'All')}</option>{cats.map(([k, l]) => <option key={k} value={k}>{loc(l) || k}</option>)}
          </select></div>
        <div><label className="label" htmlFor="price">{t('Prix maximum', 'Maximum price')} : {maxPrice.toLocaleString('fr-FR')} FCFA</label>
          <input id="price" type="range" min={0} max={max} step={500} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-48 accent-forest" /></div>
        <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="h-4 w-4 accent-forest" />{t('En stock uniquement', 'In stock only')}</label>
        <div className="ml-auto"><label className="label" htmlFor="sort">{t('Trier par', 'Sort by')}</label>
          <select id="sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">{t('Sélection JORDY', 'JORDY selection')}</option><option value="asc">{t('Prix croissant', 'Price: low to high')}</option><option value="desc">{t('Prix décroissant', 'Price: high to low')}</option>
          </select></div>
      </div>
      {list.length === 0 ? (
        <div className="py-20 text-center"><p className="font-serif text-3xl text-forest">{t('Aucun produit ne correspond', 'No products match')}</p>
          <p className="mt-2 text-sm">{t('Modifiez ou retirez un filtre.', 'Change or remove a filter.')}</p><button type="button" onClick={reset} className="btn-primary mt-6">{t('Réinitialiser les filtres', 'Reset filters')}</button></div>
      ) : (
        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <ProductCard key={p.id} product={p} onQuickView={setQuick} />)}</div>
      )}
      {quick && <QuickView product={quick} onClose={() => setQuick(null)} />}
    </div>
  )
}
