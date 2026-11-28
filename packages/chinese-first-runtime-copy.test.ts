import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const runtimePackages = ['core', 'product', 'brand', 'admin']
const userFacingAttributes = /(?:^|[\s<])(?:aria-label|placeholder|empty-text|search-placeholder|title)="([A-Za-z][^"]*)"/gm
const englishFallbacks = /\|\|\s*['"]([A-Z][A-Za-z ]+)['"]/gm

function collectVueFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)

    if (entry.isDirectory()) {
      return collectVueFiles(path)
    }

    return entry.isFile() && entry.name.endsWith('.vue') ? [path] : []
  })
}

describe('组件包运行时文案', () => {
  it('不在 Vue 模板中写死纯英文用户属性', () => {
    const violations = runtimePackages.flatMap((packageName) => {
      const sourceRoot = join(process.cwd(), 'packages', packageName, 'src')

      return collectVueFiles(sourceRoot).flatMap((file) => {
        const source = readFileSync(file, 'utf8')

        return [userFacingAttributes, englishFallbacks].flatMap((pattern) =>
          [...source.matchAll(pattern)].map((match) =>
            `${relative(process.cwd(), file)}: ${match[0]}`
          )
        )
      })
    })

    expect(
      violations,
      '面向用户的运行时文案应通过 YConfigProvider 语言包提供，或由组件 props 动态绑定。'
    ).toEqual([])
  })
})
