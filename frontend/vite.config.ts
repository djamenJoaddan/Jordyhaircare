import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Pages publiques indexables (l'admin, le panier et la commande en sont exclus).
const STATIC_PAGES = ['/', '/boutique', '/a-propos', '/contact', '/faq', '/livraison', '/retours', '/conditions', '/confidentialite']

// Génère sitemap.xml et ajoute sa ligne à robots.txt au moment du build.
// Nécessite VITE_SITE_URL (ex. https://jordyhaircare.com) ; sans elle, rien n'est généré.
function sitemap(siteUrl: string | undefined): Plugin {
  return {
    name: 'jordy-sitemap',
    apply: 'build',
    generateBundle() {
      if (!siteUrl) { this.warn('VITE_SITE_URL absent : sitemap.xml non généré.'); return }
      const base = siteUrl.replace(/\/$/, '')
      // Fiches produits : slugs lus dans le catalogue (src/data/products.ts), produits publiés uniquement.
      const catalogue = readFileSync('src/data/products.ts', 'utf-8')
      const slugs = [...catalogue.matchAll(/slug: '([^']+)'[\s\S]*?published: (true|false)/g)].filter((m) => m[2] === 'true').map((m) => m[1])
      const paths = [...STATIC_PAGES, ...slugs.map((s) => `/produit/${s}`)]
      const urls = paths.map((p) => `  <url><loc>${base}${p}</loc></url>`).join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${base}/sitemap.xml\n` })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return { plugins: [react(), sitemap(env.VITE_SITE_URL)] }
})
