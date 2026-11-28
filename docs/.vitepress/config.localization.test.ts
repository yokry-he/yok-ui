import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import config, {
  blockSidebar,
  componentSidebar,
  guideSidebar,
  packageSidebar,
  resourceSidebar
} from './config'

function collectLabels(groups: Array<{ text?: string; items?: Array<{ text?: string }> }>) {
  return groups.flatMap((group) => [group.text, ...(group.items ?? []).map((item) => item.text)])
}

function collectLinks(groups: Array<{ items?: Array<{ link?: string }> }>) {
  return groups.flatMap((group) => (group.items ?? []).map((item) => item.link)).filter(Boolean) as string[]
}

function firstMarkdownHeading(source: string) {
  let insideFence = false

  for (const line of source.split('\n')) {
    if (/^```/.test(line)) {
      insideFence = !insideFence
      continue
    }

    if (!insideFence && /^#\s+/.test(line)) {
      return line
    }
  }

  return ''
}

function publicMarkdownHeadings(source: string) {
  const headings: string[] = []
  let insideFence = false

  for (const line of source.split('\n')) {
    if (/^```/.test(line)) {
      insideFence = !insideFence
      continue
    }

    if (!insideFence && /^#{1,2}\s+/.test(line)) {
      headings.push(line)
    }
  }

  return headings
}

describe('文档站中文基线', () => {
  it('以简体中文作为根站点语言', () => {
    expect(config.lang).toBe('zh-CN')
  })

  it('主要侧边栏不再使用孤立的纯英文导航文案', () => {
    const labels = [
      ...collectLabels(guideSidebar),
      ...collectLabels(componentSidebar),
      ...collectLabels(packageSidebar),
      ...collectLabels(resourceSidebar),
      ...collectLabels(blockSidebar)
    ].filter(Boolean)

    expect(labels).toContain('指南')
    expect(labels).toContain('组件总览')
    expect(labels).toContain('包与安装')
    expect(labels).toContain('资源')
    expect(labels).toContain('场景区块')
    expect(labels).not.toContain('Overview')
    expect(labels).not.toContain('Resources')
    expect(labels).not.toContain('Blocks')
    expect(labels.every((label) => /[\u3400-\u9fff]/u.test(label))).toBe(true)
  })

  it('提供中文搜索、页脚和辅助导航文案', () => {
    expect(config.themeConfig?.search).toMatchObject({
      provider: 'local'
    })
    expect(config.themeConfig?.footer).toEqual({
      message: '清爽、可爱、面向生产环境的 Vue 3 组件系统。',
      copyright: 'Yok UI 组件库'
    })
    expect(config.themeConfig?.sidebarMenuLabel).toBe('菜单')
    expect(config.themeConfig?.returnToTopLabel).toBe('返回顶部')
  })

  it('修正 VitePress 默认主题中硬编码的英文导航辅助标签', () => {
    const layout = readFileSync('docs/.vitepress/theme/Layout.vue', 'utf8')
    const labels = readFileSync('docs/.vitepress/theme/DocsNavigationLabels.vue', 'utf8')

    expect(layout).toContain('<DocsNavigationLabels />')
    expect(labels).toContain("'#main-nav-aria-label': '主导航'")
    expect(labels).toContain("'#sidebar-aria-label': '侧边栏导航'")
    expect(labels).toContain("'#doc-footer-aria-label': '翻页导航'")
    expect(labels).toContain("'mobile navigation': '移动端导航'")
    expect(labels).toContain("'extra navigation': '更多导航'")
    expect(labels).toContain("'toggle section': '展开或收起分组'")
    expect(labels).toContain('链接到“')
  })

  it('所有公开栏目页面都使用中文优先的正文标题', () => {
    const links = collectLinks([
      ...guideSidebar,
      ...packageSidebar,
      ...resourceSidebar,
      ...blockSidebar
    ]).filter((link) => !link.endsWith('/'))

    links.forEach((link) => {
      const pageSource = readFileSync(`docs${link}.md`, 'utf8')

      expect(firstMarkdownHeading(pageSource), `${link} should use a Chinese-first H1`).toMatch(
        /^# [\u3400-\u9fff]/u
      )
      publicMarkdownHeadings(pageSource).forEach((heading) => {
        expect(heading, `${link} should not expose a pure-English public heading`).toMatch(
          /[\u3400-\u9fff]/u
        )
      })
    })
  })

  it('所有公开示例块都使用中文优先的标题和说明', () => {
    const links = new Set(collectLinks([
      ...guideSidebar,
      ...componentSidebar,
      ...packageSidebar,
      ...resourceSidebar,
      ...blockSidebar
    ]).filter((link) => !link.endsWith('/')))

    links.forEach((link) => {
      const pageSource = readFileSync(`docs${link}.md`, 'utf8')
      const demoBlocks = pageSource.match(/<DocDemo[\s\S]*?>/g) ?? []

      demoBlocks.forEach((block) => {
        const title = block.match(/\btitle="([^"]+)"/)?.[1]
        const description = block.match(/\bdescription="([^"]+)"/)?.[1]

        if (title) {
          expect(title, `${link} should not expose a pure-English demo title`).toMatch(/[\u3400-\u9fff]/u)
        }

        if (description) {
          expect(description, `${link} should not expose a pure-English demo description`).toMatch(/[\u3400-\u9fff]/u)
        }
      })
    })
  })

  it('组件页的浏览器标题元数据使用中文优先文案', () => {
    const links = new Set(collectLinks(componentSidebar).filter((link) => !link.endsWith('/')))

    links.forEach((link) => {
      const pageSource = readFileSync(`docs${link}.md`, 'utf8')
      const title = pageSource.match(/^title:\s*(.+)$/m)?.[1]

      if (title) {
        expect(title, `${link} should use a Chinese-first page title`).toMatch(/^[\u3400-\u9fff]/u)
      }
    })
  })
})
