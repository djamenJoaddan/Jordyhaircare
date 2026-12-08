
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react'
import type { Product, Variant } from '../data/products'
import { useProductCatalog } from './productCatalog'
import { DISCOUNT_CODES } from '../data/site'
import { API_URL, api } from './api'

export interface CartLine {
  productId: string
  variantId: string
  qty: number
}

interface State {
  lines: CartLine[]
  code: string | null
  percent: number // remise du code, vérifiée à l'application (le serveur recalcule de toute façon à la commande)
}

type Action =
  | { type: 'add'; line: CartLine }
  | { type: 'set'; productId: string; variantId: string; qty: number }
  | { type: 'remove'; productId: string; variantId: string }
  | { type: 'code'; code: string | null; percent: number }
  | { type: 'clear' }

const KEY = 'jordy-cart-v1'

function findVariant(
  productId: string,
  variantId: string,
  catalog: Product[],
): { product: Product; variant: Variant } | null {
  const product = catalog.find((p) => p.id === productId)
  const variant = product?.variants.find((v) => v.id === variantId)

  return product && variant ? { product, variant } : null
}

function reducer(s: State, a: Action, catalog: Product[]): State {
  const same = (l: CartLine, p: string, v: string) =>
    l.productId === p && l.variantId === v

  const cap = (p: string, v: string, qty: number) =>
    Math.max(
      0,
      Math.min(
        Math.floor(Number.isFinite(qty) ? qty : 0),
        findVariant(p, v, catalog)?.variant.stock ?? 0,
      ),
    )

  switch (a.type) {
    case 'add': {
      const existing = s.lines.find((l) =>
        same(l, a.line.productId, a.line.variantId),
      )

      const qty = cap(
        a.line.productId,
        a.line.variantId,
        (existing?.qty ?? 0) + a.line.qty,
      )

      if (qty === 0) return s

      const lines = existing
        ? s.lines.map((l) =>
            l === existing ? { ...l, qty } : l,
          )
        : [...s.lines, { ...a.line, qty }]

      return { ...s, lines }
    }

    case 'set': {
      const qty = cap(a.productId, a.variantId, a.qty)

      return {
        ...s,
        lines: s.lines.flatMap((l) =>
          same(l, a.productId, a.variantId)
            ? qty > 0
              ? [{ ...l, qty }]
              : []
            : [l],
        ),
      }
    }

    case 'remove':
      return {
        ...s,
        lines: s.lines.filter(
          (l) => !same(l, a.productId, a.variantId),
        ),
      }

    case 'code':
      return { ...s, code: a.code, percent: a.percent }

    case 'clear':
      return { lines: [], code: null, percent: 0 }
  }
}

function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    const lines: CartLine[] = (raw?.lines ?? []).filter(
      (l: CartLine) =>
        l &&
        typeof l.productId === 'string' &&
        typeof l.variantId === 'string' &&
        Number.isFinite(l.qty) &&
        l.qty > 0,
    )

    const percent = Number.isFinite(raw?.percent) ? Math.min(100, Math.max(0, raw.percent)) : 0
    return { lines, code: raw?.code && percent ? raw.code : null, percent: raw?.code ? percent : 0 }
  } catch {
    return { lines: [], code: null, percent: 0 }
  }
}

interface Ctx {
  lines: (CartLine & { product: Product; variant: Variant })[]
  count: number
  subtotal: number
  discount: number
  discountPercent: number
  code: string | null
  add: (product: Product, variant: Variant, qty?: number) => void
  setQty: (l: CartLine, qty: number) => void
  remove: (l: CartLine) => void
  applyCode: (code: string) => Promise<boolean>
  clear: () => void
  drawerOpen: boolean
  setDrawerOpen: (o: boolean) => void
}

const CartCtx = createContext<Ctx | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useProductCatalog()
  const [state, dispatch] = useReducer(
    (s: State, a: Action) => reducer(s, a, products),
    undefined,
    load,
  )
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      // Stockage indisponible.
    }
  }, [state])

  const value = useMemo<Ctx>(() => {
    const lines = state.lines.flatMap((l) => {
      const found = findVariant(l.productId, l.variantId, products)
      return found ? [{ ...l, ...found }] : []
    })

    const subtotal = lines.reduce(
      (total, l) => total + l.variant.price * l.qty,
      0,
    )

    const percent = state.code ? state.percent : 0

    return {
      lines,
      subtotal,
      discountPercent: percent,
      discount: Math.round((subtotal * percent) / 100),
      code: percent ? state.code : null,
      count: lines.reduce((total, l) => total + l.qty, 0),

      add: (product, variant, qty = 1) =>
        dispatch({
          type: 'add',
          line: {
            productId: product.id,
            variantId: variant.id,
            qty,
          },
        }),

      setQty: (l, qty) =>
        dispatch({
          type: 'set',
          productId: l.productId,
          variantId: l.variantId,
          qty,
        }),

      remove: (l) =>
        dispatch({
          type: 'remove',
          productId: l.productId,
          variantId: l.variantId,
        }),

      applyCode: async (code) => {
        const normalized = code.trim().toUpperCase()
        if (!normalized) return false
        let percent = 0
        if (API_URL) {
          // Codes gérés dans l'admin : vérifiés par le serveur.
          percent = await api<{ percent: number }>(`/discounts/${encodeURIComponent(normalized)}`).then((r) => r.percent, () => 0)
        } else {
          percent = DISCOUNT_CODES.find((c) => c.code === normalized)?.percent ?? 0
        }
        if (percent) dispatch({ type: 'code', code: normalized, percent })
        return percent > 0
      },

      clear: () => dispatch({ type: 'clear' }),
      drawerOpen,
      setDrawerOpen,
    }
  }, [state, drawerOpen, products])

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useCart() {
  const context = useContext(CartCtx)

  if (!context) {
    throw new Error('useCart doit être utilisé dans CartProvider')
  }

  return context
}