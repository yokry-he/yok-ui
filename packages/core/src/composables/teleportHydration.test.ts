import { createSSRApp, defineAsyncComponent, defineComponent, h, nextTick, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import YConfigProvider from '../components/config-provider/YConfigProvider.vue'
import YSelect from '../components/select/YSelect.vue'
import YTooltip from '../components/tooltip/YTooltip.vue'

it('异步子树延迟水合时先复用 SSR 内联浮层，再移动至已挂载的 Provider Portal', async () => {
  const controls = defineComponent({
    setup: () => () => h('div', [
      h(YSelect, { label: '密度', options: [] }),
      h(YTooltip, { content: '提示' }, () => h('button', '触发')),
      h('span', { 'data-end': '' }, '结尾')
    ])
  })
  const root = (load: () => Promise<Component>) => {
    const AsyncControls = defineAsyncComponent(load)
    return { render: () => h(YConfigProvider, null, () => h(AsyncControls)) }
  }
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = await renderToString(createSSRApp(root(async () => controls)))
  const serverEnd = container.querySelector('[data-end]')
  const tooltip = container.querySelector('[role=tooltip]')
  let release!: (component: Component) => void
  const app = createSSRApp(root(() => new Promise(resolve => { release = resolve })))
  const warnings: string[] = []
  app.config.warnHandler = warning => warnings.push(warning)
  const error = vi.spyOn(console, 'error')
  try {
    app.mount(container)
    await nextTick()
    release(controls)
    await flushPromises()
    await nextTick()
    expect(warnings.filter(warning => /hydration/i.test(warning))).toEqual([])
    expect(error).not.toHaveBeenCalledWith(expect.stringMatching(/hydration/i))
    expect(container.querySelector('[data-end]')).toBe(serverEnd)
    expect(container.querySelector('[data-yok-portal] [role=tooltip]')).toBe(tooltip)
  } finally {
    app.unmount()
    error.mockRestore()
    container.remove()
  }
})
