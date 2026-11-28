import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function readComponentDoc(name: string) {
  return readFileSync(resolve(__dirname, `../../components/${name}.md`), 'utf8')
}

describe('Chinese-first component examples', () => {
  it('keeps every component page Chinese-first, including assistive example labels', () => {
    const componentDocs = readdirSync(resolve(__dirname, '../../components'))
      .filter((name) => name.endsWith('.md'))
      .map((name) => ({
        name,
        source: readComponentDoc(name.replace(/\.md$/, ''))
      }))

    const englishOnlyHeadings = componentDocs.flatMap(({ name, source }) => {
      const heading = source.match(/^# (.+)$/m)?.[1] ?? ''

      return heading && !/[\u3400-\u9fff]/.test(heading) ? [`${name}: ${heading}`] : []
    })
    const englishOnlyDemoCopy = componentDocs.flatMap(({ name, source }) =>
      Array.from(source.matchAll(/<DocDemo[\s\S]*?>/g)).flatMap((match) => {
        const block = match[0]
        const title = block.match(/title="([^"]+)"/)?.[1] ?? ''
        const description = block.match(/description="([^"]+)"/)?.[1] ?? ''

        return [title, description]
          .filter((value) => value && !/[\u3400-\u9fff]/.test(value))
          .map((value) => `${name}: ${value}`)
      })
    )
    const staleDevelopmentCopy = componentDocs
      .filter(({ source }) => /planned for the next phase|下一阶段(?:实现|补齐|提供)/i.test(source))
      .map(({ name }) => name)

    expect(englishOnlyHeadings).toEqual([])
    expect(englishOnlyDemoCopy).toEqual([])
    expect(staleDevelopmentCopy).toEqual([])
  })

  it('uses Chinese business copy in the current component documentation', () => {
    const inputNumber = readComponentDoc('input-number')
    const progress = readComponentDoc('progress')
    const table = readComponentDoc('table')
    const virtualTable = readComponentDoc('virtual-table')
    const upload = readComponentDoc('upload')

    expect(inputNumber).toContain('label="数量"')
    expect(inputNumber).not.toMatch(/label="(?:Quantity|Rating|Budget|Coverage threshold)"/)
    expect(inputNumber).not.toContain('Threshold must be reviewed before release.')

    expect(progress).toContain('label="构建进度"')
    expect(progress).not.toMatch(/label="(?:Package build|Test coverage|Storage usage|Small task|Default task|Large task)"/)

    expect(table).toContain("label: '组件'")
    expect(table).toContain('caption="组件成熟度"')
    expect(table).not.toContain('No components matched')
    expect(table).not.toContain('Try another filter or create a component.')

    expect(virtualTable).toContain("label: '组件'")
    expect(virtualTable).toContain("const tableState = ref('共 1000 行 · 虚拟视口')")
    expect(virtualTable).not.toContain('Component readiness matrix')

    expect(upload).toContain('label="上传组件素材"')
    expect(upload).toContain('drop-label="将发布包拖到此处"')
    expect(upload).not.toContain('Choose screenshots, icons, or design notes')
    expect(upload).not.toContain('Temporary files are blocked before upload.')
  })

  it('keeps high-frequency form and selection controls free from pure-English visible copy', () => {
    const highFrequencyDocs = [
      'autocomplete',
      'cascader',
      'date-picker',
      'date-range-picker',
      'date-time-picker',
      'input',
      'input-tag',
      'mention',
      'select',
      'time-picker',
      'time-select',
      'tree-select',
      'virtualized-select'
    ]
    const visibleAttributes = [
      'label',
      'placeholder',
      'search-placeholder',
      'empty-text'
    ]
    const attributePattern = new RegExp(`(?:${visibleAttributes.join('|')})="([^"]+)"`, 'g')
    const technicalCopyPattern = /^(?:Y[A-Z][A-Za-z]+|#[0-9A-Fa-f]{3,8})$/

    const violations = highFrequencyDocs.flatMap((name) => {
      const source = readComponentDoc(name)

      return Array.from(source.matchAll(attributePattern)).flatMap((match) => {
        const value = match[1]
        const isPureEnglish = /[A-Za-z]/.test(value) && !/[\u3400-\u9fff]/.test(value)

        return isPureEnglish && !technicalCopyPattern.test(value)
          ? [`${name}.md: ${match[0]}`]
          : []
      })
    })

    expect(violations).toEqual([])
  })
})
