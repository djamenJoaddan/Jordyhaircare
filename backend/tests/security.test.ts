// Solidité du mot de passe admin et du secret JWT.
import { describe, expect, it, vi } from 'vitest'
import { weakPasswordReason, weakSecretReason } from '../src/lib/security.js'

describe('mot de passe admin', () => {
  it.each([
    ['jordyhaircare', 'mot courant'], ['Court1!', '12 caractères'], ['toutenminuscules', 'trois types'],
    ['Admin2026!Shop', 'mot courant'], ['Aaaaaaaaaaa1!', 'répétés'],
  ])('refuse « %s »', (pw) => { expect(weakPasswordReason(pw)).not.toBeNull() })
  it("refuse un mot de passe qui contient l'adresse e-mail", () => {
    expect(weakPasswordReason('Boutique-Terry-2026', 'terry@exemple.com')).toMatch(/e-mail/)
  })
  it('accepte un mot de passe solide', () => {
    expect(weakPasswordReason('Vx7-plume-Noir-42', 'gerant@exemple.com')).toBeNull()
  })
})

describe('secret JWT', () => {
  it("détecte la valeur d'exemple et un secret peu varié", () => {
    expect(weakSecretReason('remplacez-moi-par-une-longue-chaine-aleatoire')).not.toBeNull()
    expect(weakSecretReason('x'.repeat(40))).not.toBeNull()
    expect(weakSecretReason('9f2c6b1e8a7d4f30c5e2b9a1d6f8e3c7a0b4d2e9f1c6a8b3')).toBeNull()
  })
  it("refuse de démarrer en production avec le secret d'exemple", async () => {
    vi.resetModules()
    Object.assign(process.env, { MONGODB_URI: 'mongodb://127.0.0.1:1/x', JWT_SECRET: 'remplacez-moi-par-une-longue-chaine-aleatoire', NODE_ENV: 'production' })
    await expect(import('../src/config.js')).rejects.toThrow(/exemple/)
    process.env.NODE_ENV = 'test'; process.env.JWT_SECRET = 'x'.repeat(40)
  })
})
