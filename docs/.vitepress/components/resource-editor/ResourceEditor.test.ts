import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ResourceEditor from './ResourceEditor.vue'

beforeEach(() => {
  // happy-dom 没有跨标签写锁；真实互斥由浏览器双标签用例验证。
  const locks = { request: async (_key: string, write: () => unknown) => {
    await new Promise<void>(resolve => setTimeout(resolve, 0))
    return write()
  } }
  vi.spyOn(navigator, 'locks', 'get').mockReturnValue(locks as LockManager)
})

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
  document.body.replaceChildren()
})

it('在对照侧校验名称、重试保存，并同步两个清单', async () => {
  const wrapper = mount(ResourceEditor, { attachTo: document.body })
  try {
    await wrapper.get('input[type="search"]').setValue('DS-101')
    await wrapper.get('button[aria-pressed="false"]').trigger('click')
    const editButtons = wrapper.findAll('button[aria-label="编辑品牌色板"]')
    expect(editButtons).toHaveLength(2)
    await editButtons[1].trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    const name = dialog.get('input')
    await name.setValue('图标源文件')
    await dialog.get('form').trigger('submit')
    await vi.waitFor(() => expect(dialog.get('[role="alert"]').text()).toContain('名称已被使用'))
    expect(name.element.value).toBe('图标源文件')
    await name.setValue('品牌主色')
    await dialog.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.findAll('button[aria-label="编辑品牌主色"]')).toHaveLength(2))
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  } finally { wrapper.unmount() }
})

it('Escape 先收起状态选项，再关闭抽屉，取消保留原记录', async () => {
  const wrapper = mount(ResourceEditor, { attachTo: document.body })
  try {
    const opener = wrapper.get('button[aria-label="编辑品牌色板"]')
    await opener.trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    await dialog.get('input').setValue('未保存名称')
    const combo = dialog.get('[role="combobox"]')
    await combo.trigger('keydown', { key: 'Enter' })
    await combo.trigger('keydown', { key: 'Escape' })
    expect(combo.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    await combo.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(document.activeElement).toBe(opener.element)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="编辑未保存名称"]').exists()).toBe(false)
  } finally { wrapper.unmount() }
})

it('存储写入失败保留草稿，重试成功后重新打开页面仍保留修改', async () => {
  const wrapper = mount(ResourceEditor, { attachTo: document.body })
  try {
    await wrapper.get('button[aria-label="编辑品牌色板"]').trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    await dialog.get('input').setValue('新版色板')
    const store = window.localStorage
    const write = vi.fn(store.setItem.bind(store)).mockImplementationOnce(() => {
      throw new DOMException('存储空间不足', 'QuotaExceededError')
    })
    vi.spyOn(window, 'localStorage', 'get').mockReturnValue(new Proxy(store, {
      get: (target, key) => key === 'setItem' ? write : key === 'getItem' ? target.getItem.bind(target) : Reflect.get(target, key)
    }))
    await dialog.get('form').trigger('submit')
    expect(dialog.get('form').attributes('aria-busy')).toBe('true')
    await dialog.get('form').trigger('submit')
    await vi.waitFor(() => expect(dialog.get('[role="alert"]').text()).toContain('保存失败'))
    expect(write).toHaveBeenCalledTimes(1)
    expect(dialog.get('input').element.value).toBe('新版色板')
    expect(wrapper.find('button[aria-label="编辑品牌色板"]').exists()).toBe(true)
    await dialog.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.find('[role="dialog"]').exists()).toBe(false))
    expect(write).toHaveBeenCalledTimes(2)
  } finally { wrapper.unmount() }
  const reopened = mount(ResourceEditor)
  try {
    await flushPromises()
    expect(reopened.find('button[aria-label="编辑新版色板"]').exists()).toBe(true)
  } finally { reopened.unmount() }
})

it('在打开的对照抽屉切换主题时保留未保存的名称和状态', async () => {
  const wrapper = mount(ResourceEditor, { attachTo: document.body })
  try {
    await wrapper.get('button[aria-pressed="false"]').trigger('click')
    const pane = wrapper.findAll('.resource-surface')[1]
    await pane.get('button[aria-label="编辑品牌色板"]').trigger('click')
    const dialog = pane.get('[role="dialog"]')
    const name = dialog.get('input')
    await name.setValue('色板草稿')
    const [status, theme] = dialog.findAll('[role="combobox"]')
    await status.trigger('click')
    await pane.findAll('[role="option"]')[2].trigger('click')
    await theme.trigger('click')
    await pane.findAll('[role="option"]')[5].trigger('click')
    expect(pane.attributes('data-yok-theme-mode')).toBe('high-contrast')
    expect(name.element.value).toBe('色板草稿')
    expect(status.text()).toContain('已归档')
    expect(pane.find('button[aria-label="编辑品牌色板"]').exists()).toBe(true)
  } finally { wrapper.unmount() }
})

it.each(['载入最新版本', '保存合并结果'])('旧版记录发生冲突时保留草稿，支持%s', async action => {
  const key = 'yok-resource-editor.v1.DS-101'
  const store = window.localStorage
  store.setItem(key, JSON.stringify({ name: '初稿', status: 'draft' }))
  const wrapper = mount(ResourceEditor, { attachTo: document.body })
  try {
    await flushPromises()
    await wrapper.get('button[aria-label="编辑初稿"]').trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    const name = dialog.get('input')
    await name.setValue('本地草稿')
    const external = { name: '远端修改', status: 'ready', revision: 1 }
    store.setItem(key, JSON.stringify(external))
    await dialog.get('form').trigger('submit')
    await vi.waitFor(() => expect(dialog.text()).toContain('数据已更新'))
    expect(name.element.value).toBe('本地草稿')
    expect(JSON.parse(store.getItem(key)!)).toEqual(external)
    store.setItem(key, JSON.stringify({ ...external, name: '再次更新', revision: 2 }))
    const choose = () => dialog.findAll('button').find(button => button.text() === action)!.trigger('click')
    if (action === '保存合并结果') {
      expect(dialog.findAll('fieldset')).toHaveLength(1)
      await dialog.get('input[value="draft"]').setValue(true)
    }
    await choose()
    if (action === '载入最新版本') {
      expect(name.element.value).toBe('再次更新')
      expect(dialog.get('[role="combobox"]').text()).toContain('已就绪')
      expect(JSON.parse(store.getItem(key)!).revision).toBe(2)
      await name.setValue('基于新版本编辑')
      await dialog.get('form').trigger('submit')
    } else {
      await vi.waitFor(() => expect(dialog.get('.resource-conflict').text()).toContain('再次更新'))
      expect(name.element.value).toBe('本地草稿')
      expect(dialog.get('input[value="draft"]').element).toHaveProperty('checked', false)
      await dialog.get('input[value="draft"]').setValue(true)
      await choose()
    }
    await vi.waitFor(() => expect(wrapper.find('[role="dialog"]').exists()).toBe(false))
    expect(JSON.parse(store.getItem(key)!)).toMatchObject({
      name: action === '保存合并结果' ? '本地草稿' : '基于新版本编辑',
      status: 'ready', revision: 3
    })
  } finally { wrapper.unmount() }
})
