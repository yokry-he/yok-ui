const CAMEL_BOUNDARY = /([a-z0-9])([A-Z])/g
const ACRONYM_BOUNDARY = /([A-Z]+)([A-Z][a-z])/g
const SEPARATOR = /[\s_]+/g

export function toKebabCase(value: string): string {
  return value
    .replace(ACRONYM_BOUNDARY, '$1-$2')
    .replace(CAMEL_BOUNDARY, '$1-$2')
    .replace(SEPARATOR, '-')
    .toLowerCase()
}

export function createThemeVariableName(path: string): string {
  return `--yok-${path.split('.').map(toKebabCase).join('-')}`
}

export function compareCodePoints(left: string, right: string): number {
  const leftPoints = Array.from(left, (character) => character.codePointAt(0) ?? 0)
  const rightPoints = Array.from(right, (character) => character.codePointAt(0) ?? 0)
  const sharedLength = Math.min(leftPoints.length, rightPoints.length)

  for (let index = 0; index < sharedLength; index += 1) {
    const difference = leftPoints[index] - rightPoints[index]
    if (difference !== 0) return difference
  }

  return leftPoints.length - rightPoints.length
}
