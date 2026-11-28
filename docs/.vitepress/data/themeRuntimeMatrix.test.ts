import { describe, expect, it } from 'vitest'
import { componentFamilies, components } from './componentRegistry'
import { runtimeCategories, runtimeExamples, runtimeStates } from './themeRuntimeMatrix'

describe('主题运行时矩阵', () => {
  it('各目录分类均有真实组件示例，且稳定 ID 唯一', () => {
    expect(runtimeCategories.map(item => item.id).sort()).toEqual(componentFamilies.map(item => item.id).sort())
    expect(new Set(runtimeExamples.map(item => item.id)).size).toBe(runtimeExamples.length)
    for (const category of runtimeCategories) {
      const examples = runtimeExamples.filter(item => item.category === category.id)
      expect(examples.length).toBeGreaterThan(0)
      for (const example of examples) expect(components.find(item => item.name === example.name)?.family).toBe(category.id)
    }
  })

  it('覆盖代表组件及九种可检查的实际状态', () => {
    expect(runtimeExamples.map(item => item.id)).toEqual(expect.arrayContaining(['button','input','select','table','modal','tooltip','message']))
    const states = [...new Set(runtimeExamples.flatMap(item => [...item.states]))].sort()
    expect(states).toEqual(runtimeStates.map(item => item.id).sort())
    expect(states).toContain('readonly')
  })
})
