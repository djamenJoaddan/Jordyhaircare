
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    setLoading(true)
    setError(null)

    try {
      const data = await api<Product[]>('/products')

      if (!Array.isArray(data)) {
        throw new Error('Invalid product catalogue response')
      }

      setProducts(data.filter((product) => product.published))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les produits.',
      )
      // Keep the local catalogue as a fallback.
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  return (
    <ProductCatalogContext.Provider
      value={{ products, loading, error, refresh }}
    >
      {children}
    </ProductCatalogContext.Provider>
  )
}

export function useProductCatalog() {
  const context = useContext(ProductCatalogContext)

  if (!context) {
    throw new Error(
      'useProductCatalog doit être utilisé dans ProductCatalogProvider',
    )
  }

  return context
}