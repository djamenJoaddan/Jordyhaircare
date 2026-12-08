export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '')

// Photo envoyée depuis l'admin (« /api/images/… ») : servie par le serveur.
export const assetUrl = (u: string) => (u.startsWith('/api/') ? `${API_URL}${u}` : u)

const currentLang = () => { try { return localStorage.getItem('jordy-lang') === 'en' ? 'en' : 'fr' } catch { return 'fr' } }
const en = () => currentLang() === 'en'

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-Lang': currentLang() }, body: body ? JSON.stringify(body) : undefined })
  } catch { throw new Error(en() ? 'Cannot reach the server. Check your connection and try again.' : 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.') }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? (en() ? 'Something went wrong. Please try again.' : 'Une erreur est survenue. Réessayez.'))
  return data as T
}
