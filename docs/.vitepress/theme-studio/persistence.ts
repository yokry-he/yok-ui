import { createDefaultThemeDraft, type YokThemeDraft } from '@yok-ui/themes'
import { MAX_DRAFT_BYTES, parseThemeDraft, stableJson, type DraftResult } from './themeDraftSchema'

export const DRAFT_STORAGE_KEY = 'yok-theme-studio.draft.v1'
export const MAX_SHARE_LENGTH = 2000
type Store = Pick<Storage, 'getItem' | 'setItem'>
interface LoadResult {
  draft: YokThemeDraft
  status: 'empty' | 'loaded' | 'recovered' | 'unavailable'
  message?: string
}

function unpack(raw: string): DraftResult {
  try {
    if (raw.length > MAX_DRAFT_BYTES + 128) throw Error()
    const entry = JSON.parse(raw)
    if (entry?.version === 1 && entry.draft?.schemaVersion === 2) return parseThemeDraft(entry.draft)
  } catch { /* 调用方负责备份损坏记录，原始内容不进入日志。 */ }
  return { ok: false, issues: [{ path: '$', message: '本地草稿格式或版本无效。' }] }
}

export function saveLocalDraft(storage: Store, draft: YokThemeDraft): { ok: boolean; message?: string } {
  const result = parseThemeDraft(draft)
  if (!result.ok) return { ok: false, message: result.issues[0].message }
  try {
    storage.setItem(DRAFT_STORAGE_KEY, stableJson({ version: 1, draft: result.draft }))
    return { ok: true }
  } catch {
    return { ok: false, message: '浏览器无法保存草稿，请检查存储权限或下载 JSON。' }
  }
}

export function loadLocalDraft(storage: Store): LoadResult {
  const fallback = createDefaultThemeDraft()
  try {
    const raw = storage.getItem(DRAFT_STORAGE_KEY)
    if (raw === null) return { status: 'empty', draft: fallback }
    const result = unpack(raw)
    if (result.ok) return { status: 'loaded', draft: result.draft }
    // 第一次损坏保留原有备份键，此后逐份编号。配额或权限异常时保留原始键。
    const prefix = DRAFT_STORAGE_KEY + '.corrupt'
    let backupKey = prefix
    let suffix = 0
    while (storage.getItem(backupKey) !== null) {
      suffix += 1
      backupKey = prefix + '.' + suffix
    }
    storage.setItem(backupKey, raw)
    const saved = saveLocalDraft(storage, fallback)
    return { status: 'recovered', draft: fallback, message: saved.ok
      ? '本地草稿已损坏，原始内容已备份，已恢复默认预设。'
      : '本地草稿已备份，当前使用默认预设；浏览器暂时无法保存。' }
  } catch {
    return { status: 'unavailable', draft: fallback, message: '本地存储不可用，当前草稿仅保存在页面中。' }
  }
}

export function listenToDraftChanges(target: Window, callback: (draft: YokThemeDraft) => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== DRAFT_STORAGE_KEY || !event.newValue) return
    if (event.storageArea && event.storageArea !== target.localStorage) return
    const next = unpack(event.newValue)
    if (next.ok) callback(next.draft)
  }
  target.addEventListener('storage', onStorage)
  return () => target.removeEventListener('storage', onStorage)
}

// LZW 词典按读取顺序编号，变长整数以七位为组。链接不依赖浏览器的压缩级别或编码器版本。
function compress(input: Uint8Array): Uint8Array {
  const dictionary = new Map<number, number>()
  const output: number[] = []
  let current = input[0]
  function emit(code: number) {
    while (code >= 128) {
      output.push((code & 127) | 128)
      code >>>= 7
    }
    output.push(code)
  }
  for (let i = 1; i < input.length; i++) {
    const key = current * 256 + input[i]
    const found = dictionary.get(key)
    if (found !== undefined) current = found
    else {
      emit(current)
      if (dictionary.size < 65280) dictionary.set(key, dictionary.size + 256)
      current = input[i]
    }
  }
  emit(current)
  return Uint8Array.from(output)
}

function expand(input: Uint8Array): Uint8Array {
  const dictionary = Array.from({ length: 256 }, (_, i) => String.fromCharCode(i))
  const pieces: string[] = []
  let previous = ''
  let bytes = 0
  for (let i = 0; i < input.length;) {
    let code = 0
    let shift = 0
    let byte: number
    do {
      if (i >= input.length || shift > 14) throw Error()
      byte = input[i++]
      code += (byte & 127) << shift
      shift += 7
    } while (byte & 128)
    const entry = dictionary[code] ?? (code === dictionary.length && previous ? previous + previous[0] : undefined)
    if (!entry || (bytes += entry.length) > MAX_DRAFT_BYTES) throw Error()
    pieces.push(entry)
    if (previous && dictionary.length < 65536) dictionary.push(previous + entry[0])
    previous = entry
  }
  return Uint8Array.from(pieces.join(''), ch => ch.charCodeAt(0))
}

export async function createShareLink(draft: YokThemeDraft, baseUrl: string, limit = MAX_SHARE_LENGTH): Promise<{ kind: 'url'; url: string } | { kind: 'file-required' }> {
  limit = Math.min(limit, MAX_SHARE_LENGTH)
  const checked = parseThemeDraft(draft)
  if (!checked.ok) throw Error(checked.issues[0].message)
  // 官方默认值不占分享码空间，解码时按相同版本的契约补回。
  const defaults = createDefaultThemeDraft()
  const changes = Object.fromEntries(Object.entries(checked.draft).filter(([key, value]) =>
    stableJson(value) !== stableJson(defaults[key as keyof YokThemeDraft])))
  const bytes = new TextEncoder().encode(stableJson(changes))
  const zipped = compress(bytes)
  const smaller = zipped.length < bytes.length
  const payload = smaller ? zipped : bytes
  // base64url 的编码长度可提前判定，超长草稿不生成字符串或不完整链接。
  if (Math.ceil(payload.length * 4 / 3) > limit) return { kind: 'file-required' }
  const binary = Array.from(payload, byte => String.fromCharCode(byte)).join('')
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const url = new URL(baseUrl)
  url.hash = 'theme=1' + (smaller ? 'z' : 'r') + '.' + encoded
  return url.href.length <= limit ? { kind: 'url', url: url.href } : { kind: 'file-required' }
}

export async function readShareLink(link: string): Promise<DraftResult> {
  try {
    const token = new URLSearchParams(new URL(link).hash.slice(1)).get('theme') ?? ''
    if (link.length > MAX_SHARE_LENGTH || !/^1[zr]\.[a-zA-Z0-9_-]+$/.test(token)) throw Error()
    const raw = atob(token.slice(3).replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(raw, ch => ch.charCodeAt(0))
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(token[1] === 'z' ? expand(bytes) : bytes)
    const changes = JSON.parse(decoded)
    if (changes === null || typeof changes !== 'object' || Array.isArray(changes)) throw Error()
    return parseThemeDraft({ ...createDefaultThemeDraft(), ...changes })
  } catch {
    return { ok: false, issues: [{ path: 'theme', message: '分享码已损坏、过长或版本不受支持，请重新复制链接或导入 JSON。' }] }
  }
}
