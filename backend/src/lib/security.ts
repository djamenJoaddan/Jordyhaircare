// Règles de solidité du mot de passe admin (vérifiées par « npm run seed »).
const COMMON = ['jordy', 'haircare', 'password', 'motdepasse', 'admin', 'azerty', 'qwerty', '123456', 'douala', 'cameroun']

// Renvoie la raison du refus, ou null si le mot de passe est acceptable.
export function weakPasswordReason(password: string, email = ''): string | null {
  if (password.length < 12) return 'au moins 12 caractères'
  const lower = password.toLowerCase()
  const local = email.split('@')[0]?.toLowerCase()
  if (local && local.length >= 3 && lower.includes(local)) return 'ne doit pas contenir l’adresse e-mail'
  const word = COMMON.find((w) => lower.includes(w))
  if (word) return `ne doit pas contenir un mot trop courant (« ${word} »)`
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length
  if (classes < 3) return 'mélanger au moins trois types : minuscules, majuscules, chiffres, symboles'
  if (new Set(password).size < 6) return 'trop de caractères répétés'
  return null
}

// Secret JWT laissé à sa valeur d'exemple, ou trop peu varié.
export function weakSecretReason(secret: string): string | null {
  if (/remplacez|changeme|example|exemple/i.test(secret)) return 'JWT_SECRET est encore la valeur d’exemple'
  if (new Set(secret).size < 10) return 'JWT_SECRET n’est pas assez aléatoire'
  return null
}
