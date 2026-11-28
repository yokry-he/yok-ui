// @vitest-environment node
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import YModal from '../modal/YModal.vue'
import YConfigProvider from './YConfigProvider.vue'
import { createYokPreferences } from './preferences'

it('无浏览器时生成完整主题作用域，Portal 挂载之前对话框保留在作用域内', async () => {
  const prefs = createYokPreferences({ defaultFamily: 'editorial', deferStorage: true })
  const app = createSSRApp({
    render: () => h(YConfigProvider, prefs.providerProps.value, () =>
      h(YModal, { open: true, title: '初始对话框' }))
  })
  const html = await renderToString(app)
  expect(html).toContain('data-yok-theme-family="editorial"')
  expect(html).toContain('role="dialog"')
  expect(html).toContain('初始对话框')
})
