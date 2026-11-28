import { expect, it } from 'vitest'
import { compileThemeDraft, createDefaultThemeDraft, getThemeFamily } from '@yok-ui/themes'
import { auditThemeDraft } from './auditThemeDraft'

it('使用组件实际继承的焦点变量，输出可定位问题与严重级排序', () => {
  const draft = createDefaultThemeDraft()
  draft.overrides = { semantic: { focus: { ringColor: '#ffffff' } }, primitive: { size: { touchTarget: '12px' } } }
  const audit = auditThemeDraft(draft, compileThemeDraft(draft, getThemeFamily(draft.family)))
  expect(audit.issues).toContainEqual(expect.objectContaining({
    code: 'SELECT_FOCUS_CONTRAST', componentId: 'select', stateId: 'focus', previewId: 'components', tokenPath: 'semantic.focus.ringColor'
  }))
  expect(audit.canPackage).toBe(false)
  expect(audit.score).toBeLessThan(100)
  expect(audit.issues[0].severity).toBe('error')
  expect(audit.issues.some(issue => issue.code === 'TOUCH_TARGET')).toBe(true)
})
