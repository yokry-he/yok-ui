/**
 * 递归冻结 JSON-like 主题数据，避免公共内置主题被调用方意外污染。
 * 使用 WeakSet 兼容共享引用与循环对象，不依赖较新的浏览器 API。
 */
export function deepFreeze<T>(value: T): DeepReadonly<T> {
  return freezeValue(value, new WeakSet<object>()) as DeepReadonly<T>
}

function freezeValue(value: unknown, visited: WeakSet<object>): unknown {
  if (typeof value !== 'object' || value === null || visited.has(value)) return value

  visited.add(value)
  for (const child of Object.values(value)) freezeValue(child, visited)
  return Object.freeze(value)
}

export type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly (infer Item)[]
    ? readonly DeepReadonly<Item>[]
    : T extends object
      ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
      : T
