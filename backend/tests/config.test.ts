// Choix de la base MongoDB : MONGODB_DB_NAME est transmis à mongoose.connect quand il est défini.
import { afterEach, describe, expect, it, vi } from 'vitest'

const load = async (env: Record<string, string | undefined>) => {
  vi.resetModules()
  for (const [k, v] of Object.entries({ MONGODB_URI: 'mongodb://127.0.0.1:1/uri_db', JWT_SECRET: 'x'.repeat(40), ...env })) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v
  }
  return import('../src/config.js')
}

describe('mongoOptions', () => {
  afterEach(() => { delete process.env.MONGODB_DB_NAME })
  it('utilise MONGODB_DB_NAME quand il est défini', async () => {
    expect((await load({ MONGODB_DB_NAME: 'jordyhaircare_db' })).mongoOptions).toEqual({ dbName: 'jordyhaircare_db' })
  })
  it("garde la base de l'URI quand il est absent", async () => {
    expect((await load({ MONGODB_DB_NAME: undefined })).mongoOptions).toEqual({})
  })
})
