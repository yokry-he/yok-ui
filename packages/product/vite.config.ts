import { createComponentLibraryConfig } from '../../scripts/build/createComponentLibraryConfig'

export default createComponentLibraryConfig(import.meta.url, [
  'vue',
  '@yok-ui/core',
  '@yok-ui/themes'
])
