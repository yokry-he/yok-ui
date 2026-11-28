import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  builtinYokLocales,
  resolveYokLocale,
  translateYokLocale,
  type YokLocale
} from './locale'

describe('Yok UI locale runtime', () => {
  it('ships English, Simplified Chinese, and Japanese locale packs', () => {
    expect(Object.keys(builtinYokLocales)).toEqual(['en-US', 'zh-CN', 'ja-JP'])
    expect(builtinYokLocales['zh-CN'].messages['select.placeholder']).toBe('请选择')
    expect(builtinYokLocales['ja-JP'].messages['common.loading']).toBe('読み込み中')
  })

  it('uses Simplified Chinese by default and for unknown locale codes', () => {
    expect(resolveYokLocale()).toBe(builtinYokLocales['zh-CN'])
    expect(resolveYokLocale('fr-FR')).toBe(builtinYokLocales['zh-CN'])
  })

  it('accepts a custom locale and falls back per message key', () => {
    const customLocale: YokLocale = {
      name: 'en-GB',
      direction: 'ltr',
      messages: {
        'common.loading': 'Loading, please wait'
      }
    }

    expect(translateYokLocale(customLocale, 'common.loading')).toBe('Loading, please wait')
    expect(translateYokLocale(customLocale, 'select.placeholder')).toBe('请选择')
  })

  it('covers common component actions with Chinese-first messages', () => {
    expect(translateYokLocale('zh-CN', 'common.search')).toBe('搜索')
    expect(translateYokLocale('zh-CN', 'common.previous')).toBe('上一项')
    expect(translateYokLocale('zh-CN', 'commandPalette.placeholder')).toBe('搜索命令')
    expect(translateYokLocale('en-US', 'commandPalette.empty')).toBe('No commands found')
    expect(translateYokLocale('ja-JP', 'commandPalette.ariaLabel')).toBe('コマンドパレット')
    expect(translateYokLocale('zh-CN', 'logoCloud.ariaLabel')).toBe('合作品牌')
    expect(translateYokLocale('zh-CN', 'input.clear')).toBe('清空输入内容')
    expect(translateYokLocale('zh-CN', 'dialog.close')).toBe('关闭对话框')
    expect(translateYokLocale('zh-CN', 'select.removeOption', { label: '核心包' })).toBe('移除 核心包')
    expect(translateYokLocale('zh-CN', 'autocomplete.placeholder')).toBe('请输入关键词')
    expect(translateYokLocale('zh-CN', 'mention.placeholder')).toBe('输入 @ 提及成员')
    expect(translateYokLocale('zh-CN', 'cascader.level', { level: 2 })).toBe('第 2 级')
    expect(translateYokLocale('zh-CN', 'treeSelect.options', { label: '组件' })).toBe('组件 的可选节点')
    expect(translateYokLocale('zh-CN', 'timePicker.confirm')).toBe('确定时间')
    expect(translateYokLocale('zh-CN', 'alert.close')).toBe('关闭提示')
    expect(translateYokLocale('zh-CN', 'notification.close')).toBe('关闭通知')
    expect(translateYokLocale('zh-CN', 'message.close')).toBe('关闭消息')
    expect(translateYokLocale('zh-CN', 'backtop.label')).toBe('返回顶部')
    expect(translateYokLocale('zh-CN', 'inputNumber.increase')).toBe('增加数值')
    expect(translateYokLocale('zh-CN', 'rate.value', { value: 4, count: 5 })).toBe('4 分，共 5 分')
    expect(translateYokLocale('zh-CN', 'progress.label')).toBe('进度')
    expect(translateYokLocale('zh-CN', 'table.selectedSummary', { selected: 2, count: 12 })).toBe('已选 2 条，共 12 条')
    expect(translateYokLocale('zh-CN', 'upload.maxFiles', { count: 1 })).toBe('最多可选择 1 个文件，请先移除一个文件后再添加。')
    expect(translateYokLocale('en-US', 'upload.empty')).toBe('No files selected yet')
    expect(translateYokLocale('ja-JP', 'table.loading')).toBe('データを読み込み中')
    expect(translateYokLocale('zh-CN', 'result.info.title')).toBe('提示信息')
    expect(translateYokLocale('en-US', 'result.404.subtitle')).toBe('The page you are looking for does not exist.')
    expect(translateYokLocale('ja-JP', 'result.success.title')).toBe('成功')
    expect(translateYokLocale('zh-CN', 'carousel.previous')).toBe('上一张')
    expect(translateYokLocale('zh-CN', 'colorPicker.clear')).toBe('清空颜色')
    expect(translateYokLocale('zh-CN', 'countdown.ariaLabel')).toBe('倒计时')
    expect(translateYokLocale('zh-CN', 'datePickerPanel.ariaLabel')).toBe('日期选择面板')
    expect(translateYokLocale('zh-CN', 'inputOtp.digit', { label: '验证码', index: 1 })).toBe('验证码第 1 位')
    expect(translateYokLocale('zh-CN', 'loading.ariaLabel')).toBe('加载中')
    expect(translateYokLocale('zh-CN', 'popover.open')).toBe('打开气泡卡片')
    expect(translateYokLocale('zh-CN', 'slider.minimum', { label: '音量' })).toBe('音量最小值')
    expect(translateYokLocale('en-US', 'transfer.moveToTarget')).toBe('Move selected to target')
    expect(translateYokLocale('ja-JP', 'tree.expand', { label: 'Core' })).toBe('Coreを展開')
  })

  it('ships list, image, statistic, calendar and tour messages in all builtin locales', () => {
    const expectedMessages = {
      'en-US': {
        'list.empty': 'No items yet',
        'image.previewWithAlt': 'Preview {alt}',
        'statistic.loading': 'Loading statistic',
        'calendar.selectedDate': 'Selected date, {date}',
        'tour.finish': 'Finish'
      },
      'zh-CN': {
        'list.empty': '暂无列表项',
        'image.previewWithAlt': '预览{alt}',
        'statistic.loading': '正在加载统计数据',
        'calendar.selectedDate': '已选择日期，{date}',
        'tour.finish': '完成'
      },
      'ja-JP': {
        'list.empty': '項目がありません',
        'image.previewWithAlt': '{alt}をプレビュー',
        'statistic.loading': '統計データを読み込み中',
        'calendar.selectedDate': '選択した日付、{date}',
        'tour.finish': '完了'
      }
    } as const

    for (const [locale, messages] of Object.entries(expectedMessages)) {
      for (const [key, value] of Object.entries(messages)) {
        expect(builtinYokLocales[locale as keyof typeof builtinYokLocales].messages[key]).toBe(value)
      }
    }
  })

  it('does not declare duplicate message keys inside builtin locale packs', () => {
    const source = readFileSync(
      `${process.cwd()}/packages/core/src/components/config-provider/locale.ts`,
      'utf8'
    )

    for (const localeName of ['enUS', 'zhCN', 'jaJP']) {
      const start = source.indexOf(`export const ${localeName}`)
      const end = source.indexOf('\nexport const ', start + 1)
      const block = source.slice(start, end === -1 ? source.length : end)
      const keys = [...block.matchAll(/^\s*'([^']+)':/gm)].map((match) => match[1])
      const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index)

      expect([...new Set(duplicates)], `${localeName} 包含重复消息键`).toEqual([])
    }
  })

  it('interpolates named message parameters and returns the key when no message exists', () => {
    expect(translateYokLocale('zh-CN', 'pagination.total', { total: 24 })).toBe('共 24 条')
    expect(translateYokLocale('ja-JP', 'unknown.key')).toBe('unknown.key')
  })
})
