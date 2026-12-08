import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { CartProvider } from './lib/cart'
import { LangProvider } from './lib/i18n'
import { ProductCatalogProvider } from './lib/productCatalog'
import { SettingsProvider } from './lib/settings'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <SettingsProvider>
        <ProductCatalogProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </ProductCatalogProvider>
        </SettingsProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
)