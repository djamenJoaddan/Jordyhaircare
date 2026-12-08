import type { Product } from '../data/products'
import { useLang } from '../lib/i18n'
import { assetUrl } from '../lib/api'

// Image produit. Sans photo fournie : visuel provisoire clairement identifié.
export default function ProductImage({ product, index = 0, className = '' }: { product: Product; index?: number; className?: string }) {
  const { t } = useLang()
  const src = product.images[index]
  if (src) return <img src={assetUrl(src)} alt={`${product.name}, ${t('vue', 'view')} ${index + 1}`} loading="lazy" className={`h-full w-full object-cover ${className}`} />
  const tint = ({ huile: '#E9D8AE', the: '#DCE7E0', creme: '#F0E9DC' } as Record<string, string>)[product.category] ?? '#EFE6D6'
  const soon = t('Photo à venir', 'Photo coming soon')
  return (
    <svg role="img" aria-label={`${product.name} : ${soon}`} viewBox="0 0 300 360" className={`h-full w-full ${className}`} preserveAspectRatio="xMidYMid slice">
      <rect width="300" height="360" fill={tint} />
      <circle cx="150" cy="150" r="92" fill="none" stroke="#B8862B" strokeWidth="1.5" />
      <g fill="#0F3D2A" opacity=".9">
        <path d="M150 215 C150 170 150 140 150 100" stroke="#0F3D2A" strokeWidth="2" fill="none" />
        <path d="M150 190 C120 185 112 165 114 150 C138 152 150 168 150 190Z" />
        <path d="M150 165 C180 160 188 140 186 125 C162 127 150 143 150 165Z" />
        <path d="M150 135 C128 128 124 112 128 100 C146 104 152 118 150 135Z" />
      </g>
      <text x="150" y="285" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="22" fontWeight="600" fill="#0F3D2A">{product.name}</text>
      <text x="150" y="310" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="11" fill="#3B2A1E">{soon}</text>
    </svg>
  )
}
