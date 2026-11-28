import { resources, statusOptions, type Resource } from './resources'

import { mergeField, type Decisions } from './resourceMerge'

const namespace = 'yok-resource-editor.v1'
const keyFor = (id: string) => namespace + '.' + id

export function isResourceStorageKey(key: string | null) {
  return key === null || resources.some(row => key === keyFor(row.id))
}

export function readResources() {
  let recovered = false
  const rows = resources.map(seed => {
    const raw = window.localStorage.getItem(keyFor(seed.id))
    if (raw !== null) {
      try {
        const entry = JSON.parse(raw)
        if (typeof entry?.name === 'string' && entry.name.trim() &&
          statusOptions.some(option => option.value === entry.status)) {
          return { id: seed.id, name: entry.name.trim(), status: entry.status, revision: Number.isSafeInteger(entry.revision) ? entry.revision : 0 } as Resource
        }
      } catch { /* 单条记录损坏时，其余记录仍可恢复。 */ }
      recovered = true
    }
    return { ...seed }
  })
  return { rows, recovered }
}

export class DuplicateResourceName extends Error {}

export class ResourceConflict extends Error {
  constructor(readonly latest: Resource) {
    super('资源已更新')
  }
}

// 没有 Web Locks 时，用同源 IndexedDB 的独占读写事务串行执行本地存储操作。
function withTransactionLock<T>(write: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(namespace + '.lock', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('mutex')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('mutex', 'readwrite')
      let result: T
      tx.oncomplete = () => { db.close(); resolve(result) }
      tx.onabort = () => { db.close(); reject(tx.error) }
      tx.objectStore('mutex').get('writer').onsuccess = () => {
        try { result = write() }
        catch (cause) { reject(cause); tx.abort() }
      }
    }
  })
}

export async function persistResource(row: Resource, expected: Resource, decisions: Decisions = {}) {
  function write() {
    const { rows } = readResources()
    const current = rows.find(item => item.id === row.id)!
    const name = mergeField(expected.name, row.name, current.name, decisions.name)
    const status = mergeField(expected.status, row.status, current.status, decisions.status)
    if ((name.needsChoice && !name.side) || (status.needsChoice && !status.side)) {
      throw new ResourceConflict(current)
    }
    if (rows.some(item => item.id !== row.id && item.name === name.value)) {
      throw new DuplicateResourceName()
    }
    const saved = { ...current, name: name.value, status: status.value, revision: (current.revision ?? 0) + 1 }
    window.localStorage.setItem(keyFor(row.id), JSON.stringify(saved))
    return {
      rows: rows.map(item => item.id === row.id ? saved : item),
      saved,
      merged: current.name !== expected.name || current.status !== expected.status
    }
  }
  // 同源标签页串行校验名称并写入；按编号分键，避免覆盖其他资源的更改。
  if (navigator.locks) return navigator.locks.request(namespace, write)
  return withTransactionLock(write)
}
