import { Link } from 'react-router-dom'
import { useProductCatalog } from '../lib/productCatalog'
import { FAQ, SITE, whatsappLink } from '../data/site'
import { useLang } from '../lib/i18n'
import { useSeo } from '../lib/seo'
import ProductCard from '../components/ProductCard'

export default function Home() {
  const { t, loc } = useLang()
  useSeo(t('JORDY Haircare · Soins capillaires naturels', 'JORDY Haircare · Natural hair care'),
    t('Huile, thé et crème capillaires JORDY Haircare. Créé par la nature et béni par Dieu. Livraison à Douala.', 'Hair oil, hair tea and hair cream by JORDY Haircare. Created by nature and blessed by God. Delivery in Douala.'))
  const { products } = useProductCatalog()
const featured = products.filter((p) => p.featured)
  const wa = whatsappLink('Bonjour JORDY Haircare, je souhaite commander vos produit.')
  const steps = [
    [t('Choisissez vos soins', 'Choose your treatments'), t('Ajoutez les produits et les quantités qui vous conviennent à votre panier.', 'Add the products and quantities you want to your cart.')],
    [t('Indiquez votre livraison', 'Enter your delivery details'), t('Ville, quartier et téléphone suffisent pour être livrée.', 'City, neighborhood and phone number are all we need to deliver.')],
    [t('Payez comme vous préférez', 'Pay your way'), t('À la livraison, par MTN Mobile Money ou Orange Money.', 'On delivery, by MTN Mobile Money or Orange Money.')],
  ]
  return (
    <>
      <section className="overflow-hidden bg-sand">
        <div className="container-x grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-5xl leading-[1.05] sm:text-6xl">{t('Des soins capillaires nés de la nature.', 'Hair care born from nature.')}</h1>
            <p className="mt-5 max-w-md text-lg leading-8">{t('Une huile, un thé capillaire et une crème : la gamme JORDY Haircare, livrée chez vous à Douala.', 'An oil, a hair tea and a cream: the JORDY Haircare range, delivered to you in Douala.')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/boutique" className="btn-primary">{t('Découvrir la boutique', 'Discover the shop')}</Link>
              <Link to="/a-propos" className="btn-outline">{t('Notre histoire', 'Our story')}</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-3 rounded-full border border-gold" aria-hidden="true" />
            <img src="/logo.webp" alt={`${t('Emblème JORDY Haircare', 'JORDY Haircare emblem')} : ${loc(SITE.tagline)}`} width={720} height={720} fetchPriority="high" className="relative w-full rounded-full shadow-xl" />
          </div>
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="featured">
        <h2 id="featured" className="text-center text-4xl">{t('La gamme JORDY', 'The JORDY range')}</h2>
        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <p className="mt-10 text-center"><Link to="/boutique" className="btn-outline">{t('Voir toute la boutique', 'View the whole shop')}</Link></p>
      </section>

      <section className="bg-forest py-16 text-cream">
        <div className="container-x grid gap-8 md:grid-cols-2 md:items-center">
          <h2 className="text-4xl !text-cream">{t('Notre vision', 'Our vision')}</h2>
          <p className="leading-8">{t('Texte de présentation de la marque à fournir : la vision et la philosophie de JORDY Haircare. Ce paragraphe sera remplacé par vos propres mots.', 'Brand introduction to be provided: the vision and philosophy of JORDY Haircare. This paragraph will be replaced with your own words.')}</p>
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="how">
        <h2 id="how" className="text-center text-4xl">{t('Commander en trois étapes', 'Order in three steps')}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map(([title, d], i) => (
            <li key={i} className="rounded-2xl border border-gold/50 bg-white p-6">
              <span className="font-serif text-3xl text-gold-dark" aria-hidden="true">{i + 1}</span>
              <h3 className="mt-2 text-2xl">{title}</h3>
              <p className="mt-2 text-sm leading-6">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-sand py-16" aria-labelledby="faq-home">
        <div className="container-x max-w-3xl">
          <h2 id="faq-home" className="text-center text-4xl">{t('Questions fréquentes', 'Frequently asked questions')}</h2>
          <div className="mt-8 divide-y divide-bark/15 rounded-2xl bg-white px-6">
            {FAQ.slice(0, 4).map((f, i) => (
              <details key={i} className="group py-4"><summary className="cursor-pointer font-medium text-forest">{loc(f.q)}</summary><p className="mt-2 text-sm leading-6">{loc(f.a)}</p></details>
            ))}
          </div>
          <p className="mt-6 text-center"><Link to="/faq" className="text-sm font-medium text-gold-dark underline">{t('Toutes les questions', 'All questions')}</Link></p>
        </div>
      </section>

      <section className="container-x py-16 text-center">
        <h2 className="text-4xl">{t('Restez informée de nos nouveautés', 'Stay up to date with our news')}</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6">{t('Écrivez-nous sur WhatsApp pour recevoir les nouveautés et les offres JORDY.', 'Message us on WhatsApp to receive JORDY news and offers.')}</p>
        {wa
          ? <a href={wa} target="_blank" rel="noreferrer" className="btn-gold mt-6">{t('Écrire sur WhatsApp', 'Message us on WhatsApp')}</a>
          : <p className="mt-6 text-sm text-bark/70">{t('Numéro WhatsApp à configurer (VITE_WHATSAPP_NUMBER).', 'WhatsApp number to configure (VITE_WHATSAPP_NUMBER).')}</p>}
      </section>
    </>
  )
}
