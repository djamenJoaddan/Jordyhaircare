
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { API_URL, api } from './api'
import { products as localProducts, type Product } from '../data/products'

interface ProductCatalogContextType {
  products: Product[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const ProductCatalogContext =
  createContext<ProductCatalogContextType | null>(null)

export function ProductCatalogProvider({
  children,
}: {
  children: ReactNode
}) {
  const [products, setProducts] = useState<Product[]>(localProducts)
  // Sans API (mode WhatsApp), le catalogue local suffit : aucune requête.
  const [loading, setLoading] = useState(Boolean(API_URL))
  const [error, setError] = useState<string | null>(null)

  // Les mises à jour d'état n'arrivent qu'après la réponse du serveur.
  function load() {
    return api<Product[]>('/products').then((data) => {
      if (!Array.isArray(data)) {
        throw new Error('Invalid product catalogue response')
      }

      setProducts(data.filter((product) => product.published))
    }).catch((err: unknown) => {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les produits.',
      )
      // Keep the local catalogue as a fallback.
    }).finally(() => {
      setLoading(false)
    })
  }

  async function refresh() {
    if (!API_URL) return
    setLoading(true)
    setError(null)
    await load()
  }

  useEffect(() => {
    if (API_URL) void load()
  }, [])

  return (
    <ProductCatalogContext.Provider
      value={{ products, loading, error, refresh }}
    >
      {children}
    </ProductCatalogContext.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components
export function useProductCatalog() {
  const context = useContext(ProductCatalogContext)

  if (!context) {
    throw new Error(
      'useProductCatalog doit être utilisé dans ProductCatalogProvider',
    )
  }

  return context
}