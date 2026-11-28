export function createDemoSlug(value: string) {
  const normalizedValue = value.trim().toLowerCase().normalize('NFKD')
  const latinSlug = normalizedValue
    .replace(/[^\x00-\x7F]+/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (latinSlug) {
    return latinSlug
  }

  return normalizedValue
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}
