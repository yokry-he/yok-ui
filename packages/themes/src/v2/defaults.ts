import type { YokThemeDraft } from './types'

export function createDefaultThemeDraft(): YokThemeDraft {
  return {
    schemaVersion: 2,
    family: 'verdant',
    mode: 'light',
    density: 'family',
    font: 'family',
    motion: 'subtle',
    overrides: {}
  }
}
