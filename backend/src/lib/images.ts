// Photos envoyées depuis l'admin : data URL base64, vérifiées sur leur contenu réel (pas seulement leur type déclaré).
import { HttpError } from './orders'

export const MAX_IMAGE_BYTES = 1_500_000 // les photos sont réduites dans le navigateur (≈ 150 Ko) : 1,5 Mo laisse de la marge
export const MAX_IMAGES_PER_PRODUCT = 8

const SIGNATURES: { type: string; test: (b: Buffer) => boolean }[] = [
  { type: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { type: 'image/webp', test: (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
]

export function decodeImage(dataUrl: string): { contentType: string; data: Buffer } {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
  if (!m) throw new HttpError(400, 'Format d’image non accepté (JPEG, PNG ou WebP).', 'Image format not accepted (JPEG, PNG or WebP).')
  const data = Buffer.from(m[2], 'base64')
  if (data.length === 0) throw new HttpError(400, 'Image vide.', 'Empty image.')
  if (data.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'Image trop lourde (1,5 Mo maximum).', 'Image too large (1.5 MB maximum).')
  const real = SIGNATURES.find((s) => s.test(data))
  if (!real) throw new HttpError(400, 'Le fichier n’est pas une image valide.', 'The file is not a valid image.')
  return { contentType: real.type, data }
}

export const imageUrl = (id: string) => `/api/images/${id}`
