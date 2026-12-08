import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductPage from './pages/ProductPage'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import NotFound from './pages/NotFound'
import { About, Contact, Faq, Legal } from './pages/Static'

const A = (n: 'AdminShell' | 'Dashboard' | 'Orders' | 'Products' | 'Settings' | 'Inbox') => lazy(() => import('./admin/Admin').then((m) => ({ default: m[n] })))
const AdminShell = A('AdminShell'), Dashboard = A('Dashboard'), Orders = A('Orders'), Products = A('Products'), Settings = A('Settings'), Inbox = A('Inbox')

export default function App() {
  return (
    <Suspense fallback={<p className="p-8">…</p>}>
    <Routes>
      <Route path="admin" element={<AdminShell />}>
        <Route index element={<Dashboard />} />
        <Route path="commandes" element={<Orders />} />
        <Route path="produits" element={<Products />} />
        <Route path="reglages" element={<Settings />} />
        <Route path="messages" element={<Inbox />} />
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="boutique" element={<Shop />} />
        <Route path="produit/:slug" element={<ProductPage />} />
        <Route path="panier" element={<Cart />} />
        <Route path="commande" element={<Checkout />} />
        <Route path="a-propos" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="faq" element={<Faq />} />
        <Route path="confidentialite" element={<Legal page="confidentialite" />} />
        <Route path="conditions" element={<Legal page="conditions" />} />
        <Route path="livraison" element={<Legal page="livraison" />} />
        <Route path="retours" element={<Legal page="retours" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
