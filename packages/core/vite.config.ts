import { createComponentLibraryConfig } from '../../scripts/build/createComponentLibraryConfig'

export default createComponentLibraryConfig(import.meta.url, ['vue', '@yok-ui/themes'])
