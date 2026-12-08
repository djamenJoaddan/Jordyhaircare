import { useEffect } from 'react'

export function useSeo(title: string, description: string, jsonLd?: object) {
  useEffect(() => {
    document.title = title
    let m = document.querySelector('meta[name="description"]')
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.appendChild(m) }
    m.setAttribute('content', description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
    let s: HTMLScriptElement | null = null
    if (jsonLd) { s = document.createElement('script'); s.type = 'application/ld+json'; s.text = JSON.stringify(jsonLd); document.head.appendChild(s) }
    return () => { s?.remove() }
  }, [title, description, jsonLd])
}
