import { expect, it } from 'vitest'
import { mergeField } from './resourceMerge'

it.each([
  ['初始', '初始', '远端', '远端'],
  ['初始', '本地', '初始', '本地'],
  ['初始', '一致', '一致', '一致'],
  ['初始', '初始', '初始', '初始']
])('字段三方比较 %s / %s / %s 自动采用 %s', (base, draft, latest, value) => {
  expect(mergeField(base, draft, latest)).toEqual({ needsChoice: false, value })
})

it('两边有分歧时需要选择，任一侧变化后原选择失效', () => {
  const decision = { side: 'latest' as const, draft: '本地', latest: '远端' }
  expect(mergeField('初始', '本地', '远端', decision)).toMatchObject({ value: '远端', side: 'latest' })
  for (const [draft, latest] of [['新草稿', '远端'], ['本地', '新版本']]) {
    expect(mergeField('初始', draft, latest, decision)).toMatchObject({ needsChoice: true, side: undefined })
  }
})
