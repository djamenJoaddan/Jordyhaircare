import { API_URL } from '../lib/api'

const KEY = 'jordy-admin-token'
export const getToken = () => { try { return sessionStorage.getItem(KEY) } catch { return null } }
export const setToken = (t: string | null) => { try { if (t) sessionStorage.setItem(KEY, t); else sessionStorage.removeItem(KEY) } catch { /* ignore */ } }
const en = () => { try { return localStorage.getItem('jordy-lang') === 'en' } catch { return false } }

export class AuthError extends Error {}

export async function adminApi<T>(method: 'GET' | 'POST' | 'PATCH' | 'PUT', path: string, body?: unknown): Promise<T> {
  const token = getToken()
  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method, headers: { 'Content-Type': 'application/json', 'X-Lang': en() ? 'en' : 'fr', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch { throw new Error(en() ? 'Cannot reach the server.' : 'Impossible de joindre le serveur.') }
  const data = await res.json().catch(() => null)
  if (res.status === 401 && path !== '/admin/auth/login') { setToken(null); throw new AuthError(data?.error ?? 'Session expired') }
  if (!res.ok) throw new Error(data?.error ?? (en() ? 'Something went wrong.' : 'Une erreur est survenue.'))
  return data as T
}
