import { expect, it } from 'vitest'
import { themeStudioPreviews } from './previewRegistry'

it('提供五个中文异步场景和四种设备', async () => {
  expect(themeStudioPreviews.map(item => item.id)).toEqual(['home', 'docs', 'components', 'states', 'resources'])
  for (const entry of themeStudioPreviews) {
    expect(entry.label).toMatch(/[\u4e00-\u9fff]/u)
    expect(entry.devices).toEqual(['desktop','tablet','phone','custom'])
    expect((await entry.load()).default).toBeDefined()
    expect(entry.component).toBeTruthy()
  }
})
