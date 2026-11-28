import { parse } from '@vue/compiler-sfc'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import {
  yokUiComponentPackages,
  yokUiComponentStyleDependencies,
  type YokUiComponentName
} from './index'

const workspaceRoot = resolve(__dirname, '../../..')

function vueFilesIn(directory: string): string[] {
  return readdirSync(directory).flatMap((entryName) => {
    const entryPath = resolve(directory, entryName)

    return statSync(entryPath).isDirectory()
      ? vueFilesIn(entryPath)
      : entryName.endsWith('.vue')
        ? [entryPath]
        : []
  })
}

function runtimeCoreImports(filePath: string) {
  const source = readFileSync(filePath, 'utf8')
  const { descriptor } = parse(source, { filename: filePath })
  const importedComponents = new Set<string>()

  ;[descriptor.script, descriptor.scriptSetup].forEach((block) => {
    if (!block) {
      return
    }

    const sourceFile = ts.createSourceFile(
      filePath,
      block.content,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS
    )

    sourceFile.forEachChild((node) => {
      if (
        !ts.isImportDeclaration(node) ||
        !ts.isStringLiteral(node.moduleSpecifier) ||
        node.moduleSpecifier.text !== '@yok-ui/core' ||
        node.importClause?.isTypeOnly
      ) {
        return
      }

      const bindings = node.importClause?.namedBindings

      if (!bindings || !ts.isNamedImports(bindings)) {
        return
      }

      bindings.elements
        .filter((element) => !element.isTypeOnly)
        .forEach((element) => importedComponents.add(element.propertyName?.text ?? element.name.text))
    })
  })

  // 只有 Y 前缀的组件拥有组件级样式入口；组合式函数没有独立 CSS。
  return Array.from(importedComponents).filter(name => /^Y[A-Z]/.test(name))
}

describe('resolver component style dependencies', () => {
  it('tracks every runtime @yok-ui/core component import used by composite components', () => {
    ;['product', 'admin', 'brand'].forEach((packageName) => {
      const componentsRoot = resolve(workspaceRoot, 'packages', packageName, 'src/components')

      vueFilesIn(componentsRoot).forEach((filePath) => {
        const componentName = basename(filePath, '.vue') as YokUiComponentName

        if (!Object.prototype.hasOwnProperty.call(yokUiComponentPackages, componentName)) {
          return
        }

        runtimeCoreImports(filePath).forEach((dependencyName) => {
          expect(
            yokUiComponentStyleDependencies[componentName],
            `${componentName} should register the runtime style dependency ${dependencyName}`
          ).toContain(dependencyName)
        })
      })
    })
  })
})
