import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const rateDocPath = resolve(__dirname, '../../components/rate.md')

function readRateDoc() {
  return readFileSync(rateDocPath, 'utf8')
}

describe('rate static examples', () => {
  it('keeps the Chinese documentation examples Chinese-first', () => {
    const source = readRateDoc()

    expect(source).toContain("const rateTexts = ['很差', '较差', '一般', '满意', '非常满意']")
    expect(source).toContain('label="满意度"')
    expect(source).toContain('label="服务质量"')
    expect(source).toContain("const rateState = ref('满意度：4')")
    expect(source).toContain('rateState.value = `满意度：${value}`')
    expect(source).not.toContain("['Poor', 'Fair', 'Good', 'Great', 'Excellent']")
    expect(source).not.toContain('label="Service quality"')
  })
})
