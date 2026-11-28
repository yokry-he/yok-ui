import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const themeCss = readFileSync('docs/.vitepress/theme/custom.css', 'utf8')

describe('移动端文档导航', () => {
  it('不会让根节点成为额外滚动容器，以保证本地导航可以吸顶', () => {
    expect(themeCss).toMatch(/html\s*\{[^}]*overflow-x:\s*clip;/s)
    expect(themeCss).toMatch(/body\s*\{[^}]*overflow-x:\s*clip;/s)
    expect(themeCss).not.toMatch(/(?:html|body)\s*\{[^}]*overflow-x:\s*hidden;/s)
  })

  it('窄屏顶部菜单的固定定位祖先不会因背景滤镜变成包含块', () => {
    const stylesheet = document.createElement('style')
    stylesheet.textContent = themeCss
    document.head.append(stylesheet)
    try {
      const checkRules = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSMediaRule) {
            const desktop = /^\(min-width:\s*(\d+)px\)$/.exec(rule.conditionText)
            if (!desktop || Number(desktop[1]) < 768) checkRules(rule.cssRules)
          } else if (rule instanceof CSSStyleRule && rule.selectorText === '.VPNav') {
            expect(rule.style.getPropertyValue('backdrop-filter') || 'none').toBe('none')
          }
        }
      }
      checkRules(stylesheet.sheet!.cssRules)
    } finally {
      stylesheet.remove()
    }
  })

  it('明确保留移动端本地导航的顶部吸附层级', () => {
    expect(themeCss).toMatch(
      /@media\s*\(max-width:\s*959px\)[\s\S]*?\.VPLocalNav\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;[^}]*z-index:\s*20;/
    )
  })

  it('示例预览允许自身滚动且常用表单组件不会撑破预览区', () => {
    expect(themeCss).toMatch(/\.doc-demo__preview\s*\{[^}]*overflow-x:\s*auto;/s)
    expect(themeCss).toMatch(/\.doc-demo__preview\s+\.yok-select\s*\{[^}]*max-width:\s*100%;/s)
  })
})
