import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { CartProvider } from './lib/cart'
import { LangProvider } from './lib/i18n'
import { ProductCatalogProvider } from './lib/productCatalog'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <ProductCatalogProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </ProductCatalogProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
)