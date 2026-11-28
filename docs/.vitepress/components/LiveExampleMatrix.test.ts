import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import LiveExampleMatrix from './LiveExampleMatrix.vue'

describe('LiveExampleMatrix', () => {
  it('renders live example quality metrics, package filters and review queue', async () => {
    const wrapper = mount(LiveExampleMatrix)

    expect(wrapper.text()).toContain('Live Example Matrix')
    expect(wrapper.get('.live-example-matrix').attributes('id')).toBe('live-example')
    expect(wrapper.text()).toContain('examples')
    expect(wrapper.text()).toContain('workflow ready')
    expect(wrapper.text()).toContain('scenario states')
    expect(wrapper.text()).toContain('@yok-ui/core')
    expect(wrapper.text()).toContain('Needs review')
    expect(wrapper.findAll('.live-example-matrix__row').length).toBeGreaterThan(10)
    expect(wrapper.get('.live-example-matrix__row').text()).toContain('/components/')
    expect(wrapper.get('.live-example-matrix__row').text()).toContain('#live-example')

    const adminFilter = wrapper
      .findAll('.live-example-matrix__package-filter')
      .find((button) => button.text().includes('@yok-ui/admin'))

    expect(adminFilter, 'Missing admin package filter').toBeTruthy()
    await adminFilter?.trigger('click')

    expect(wrapper.get('.live-example-matrix__table').attributes('aria-label')).toContain('@yok-ui/admin')
    expect(wrapper.text()).toContain('YDataTable')
    expect(wrapper.text()).not.toContain('YButton')
  })

  it('在窄屏将矩阵改为单列，避免固定列宽撑破页面', () => {
    const styles = readFileSync('docs/.vitepress/theme/custom.css', 'utf8')
    const narrowScreenStyles = styles.slice(styles.indexOf('@media (max-width: 640px)'))

    expect(narrowScreenStyles).toMatch(
      /\.live-example-matrix__hero,[\s\S]*?\.live-example-matrix__row\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/
    )
  })
})
