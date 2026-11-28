/** ustar 文件名均由导出器固定提供。时间、所有者和顺序固定以保证重复导出结果一致。 */
function tar(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const entries = Object.keys(files).sort().map(name => ({ name, content: encoder.encode(files[name]) }))
  const length = entries.reduce((sum, entry) => sum + 512 + Math.ceil(entry.content.length / 512) * 512, 1024)
  const archive = new Uint8Array(length)
  let offset = 0
  for (const { name, content } of entries) {
    const header = archive.subarray(offset, offset + 512)
    const put = (start: number, text: string) => header.set(encoder.encode(text), start)
    put(0, 'package/' + name)
    put(100, '0000644\0')
    put(108, '0000000\0')
    put(116, '0000000\0')
    put(124, content.length.toString(8).padStart(11, '0') + '\0')
    put(136, '00000000000\0')
    put(148, '        ')
    put(156, '0')
    put(257, 'ustar\0')
    put(263, '00')
    const checksum = header.reduce((sum, byte) => sum + byte, 0)
    put(148, checksum.toString(8).padStart(6, '0') + '\0 ')
    archive.set(content, offset + 512)
    offset += 512 + Math.ceil(content.length / 512) * 512
  }
  return archive
}

/** 缺少 CompressionStream 的浏览器也能生成可安装的包。gzip 的 stored block 不需要字典。 */
function storedGzip(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const blocks = Math.ceil(bytes.length / 65535)
  const result = new Uint8Array(18 + bytes.length + 5 * blocks)
  const view = new DataView(result.buffer)
  result.set([31, 139, 8, 0, 0, 0, 0, 0, 0, 255])
  let offset = 10
  let crc = 0xffffffff
  for (let start = 0; start < bytes.length; start += 65535) {
    const end = Math.min(start + 65535, bytes.length)
    const size = end - start
    result[offset] = Number(end === bytes.length)
    view.setUint16(offset + 1, size, true)
    view.setUint16(offset + 3, ~size & 65535, true)
    const chunk = bytes.subarray(start, end)
    result.set(chunk, offset + 5)
    for (const byte of chunk) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
    offset += 5 + size
  }
  view.setUint32(offset, ~crc >>> 0, true)
  view.setUint32(offset + 4, bytes.length, true)
  return result
}

export async function createPackageArchive(files: Record<string, string>): Promise<Blob> {
  const bytes = tar(files)
  if (typeof CompressionStream === 'undefined' || typeof Blob.prototype.stream !== 'function') {
    return new Blob([storedGzip(bytes)], { type: 'application/gzip' })
  }
  const compressed = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Blob([await new Response(compressed).arrayBuffer()], { type: 'application/gzip' })
}
