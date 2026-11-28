export type YokThemeClonePrimitive = string | number | boolean | null

export type YokThemeCloneValue =
  | YokThemeClonePrimitive
  | readonly YokThemeCloneValue[]
  | { readonly [key: string]: YokThemeCloneValue | undefined }

/**
 * 深拷贝主题 V2 使用的 JSON-like 数据。
 *
 * 该实现不依赖 `structuredClone`，可运行于 Safari 14.1。主题数据只允许
 * 有限数字、字符串、布尔值、null、数组和普通对象；路径信息用于快速定位
 * 非法扩展数据。返回值保持输入的静态类型，且不会与输入共享对象或数组引用。
 */
export function cloneThemeData<T>(value: T): T {
  return cloneValue(value, '$', new Set<object>()) as T
}

function cloneValue(value: unknown, path: string, ancestors: Set<object>): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError(`主题数据 ${path} 必须是有限数字。`)
    }
    return value
  }

  if (Array.isArray(value)) {
    assertNotCircular(value, path, ancestors)
    ancestors.add(value)
    const cloned = value.map((item, index) => cloneValue(item, `${path}[${index}]`, ancestors))
    ancestors.delete(value)
    return cloned
  }

  if (isPlainObject(value)) {
    assertNotCircular(value, path, ancestors)
    ancestors.add(value)
    const cloned = Object.fromEntries(Object.entries(value)
      .filter(([, child]) => child !== undefined)
      .map(([key, child]) => [key, cloneValue(child, `${path}.${key}`, ancestors)]))

    ancestors.delete(value)
    return cloned
  }

  throw new TypeError(`主题数据 ${path} 包含不支持的 ${describeValue(value)}。`)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function assertNotCircular(value: object, path: string, ancestors: ReadonlySet<object>): void {
  if (ancestors.has(value)) {
    throw new TypeError(`主题数据 ${path} 包含循环引用。`)
  }
}

function describeValue(value: unknown): string {
  if (typeof value === 'function') return '函数'
  if (typeof value === 'symbol') return 'Symbol'
  if (typeof value === 'bigint') return 'BigInt'
  return Object.prototype.toString.call(value)
}
