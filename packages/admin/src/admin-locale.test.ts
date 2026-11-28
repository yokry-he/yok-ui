import { h, type Component } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { YConfigProvider } from '@yok-ui/core'
import YApprovalCommentBox from './components/approval-comment-box/YApprovalCommentBox.vue'
import YBulkActionBar from './components/bulk-action-bar/YBulkActionBar.vue'
import YBulkActionMenu from './components/bulk-action-menu/YBulkActionMenu.vue'
import YDataTable from './components/data-table/YDataTable.vue'
import YFieldArray from './components/field-array/YFieldArray.vue'
import YResourcePage from './components/resource-page/YResourcePage.vue'
import YReviewWorkflow from './components/review-workflow/YReviewWorkflow.vue'
import YSavedViewManager from './components/saved-views/YSavedViewManager.vue'
import YSavedViews from './components/saved-views/YSavedViews.vue'
import YSchemaForm from './components/schema-form/YSchemaForm.vue'
import YSearchForm from './components/search-form/YSearchForm.vue'
import YSearchPanel from './components/search-panel/YSearchPanel.vue'
import YStatusTimeline from './components/status-timeline/YStatusTimeline.vue'

function mountWithLocale(component: Component, props: Record<string, unknown>, locale = 'zh-CN') {
  return mount(YConfigProvider, {
    props: { locale },
    slots: {
      default: () => h(component, props)
    }
  })
}

describe('@yok-ui/admin 中文优先运行时文案', () => {
  it('复用 common.* 翻译键并跟随全局语言切换', () => {
    const zhWrapper = mountWithLocale(YSearchPanel, {
      modelValue: {},
      fields: []
    })
    const enWrapper = mountWithLocale(YSearchPanel, {
      modelValue: {},
      fields: []
    }, 'en-US')

    expect(zhWrapper.text()).toContain('搜索')
    expect(zhWrapper.text()).toContain('重置')
    expect(enWrapper.text()).toContain('Search')
    expect(enWrapper.text()).toContain('Reset')
  })

  it('为数据与搜索组件提供中文默认文案', async () => {
    const table = mountWithLocale(YDataTable, {
      columns: [{ key: 'name', label: '名称' }],
      data: [],
      loading: true,
      showColumnSettings: true,
      showDensitySettings: true
    })
    const search = mountWithLocale(YSearchForm, {
      modelValue: {},
      title: '筛选',
      fields: [
        { key: 'keyword', label: '关键词' },
        { key: 'status', label: '状态' },
        { key: 'owner', label: '负责人' },
        { key: 'package', label: '包' }
      ],
      collapsedCount: 2
    })

    expect(table.text()).toContain('加载中')
    expect(table.text()).toContain('列设置')
    expect(table.text()).toContain('密度')
    expect(search.attributes('lang')).toBe('zh-CN')
    expect(search.text()).toContain('未应用筛选条件')
    expect(search.text()).toContain('更多筛选')

    await search.findAllComponents({ name: 'YButton' })[2].trigger('click')
    expect(search.text()).toContain('收起')
  })

  it('为批量操作、审批与工作流提供中文默认文案', async () => {
    const bar = mountWithLocale(YBulkActionBar, {
      selectedRowKeys: ['1'],
      actions: []
    })
    const menu = mountWithLocale(YBulkActionMenu, {
      selectedRowKeys: ['1'],
      actions: [{ label: '归档', value: 'archive', requiresConfirm: true }]
    })
    const approval = mountWithLocale(YApprovalCommentBox, {
      modelValue: '',
      required: true
    })
    const workflow = mountWithLocale(YReviewWorkflow, {
      items: []
    })

    expect(bar.text()).toContain('已选择 1 项')
    expect(bar.text()).toContain('清空')
    expect(menu.text()).toContain('更多操作')
    expect(approval.text()).toContain('审批意见')
    expect(approval.text()).toContain('批准')
    expect(workflow.text()).toContain('审核流程')
    expect(workflow.text()).toContain('待处理')

    await approval.find('.yok-approval-comment-box__submit').trigger('click')
    expect(approval.text()).toContain('请输入审批意见。')
  })

  it('为保存视图、资源页、SchemaForm 与 FieldArray 提供中文默认文案', () => {
    const savedViews = mountWithLocale(YSavedViews, {
      modelValue: '',
      items: []
    })
    const manager = mountWithLocale(YSavedViewManager, {
      modelValue: '',
      items: []
    })
    const resource = mountWithLocale(YResourcePage, {
      title: '组件资源',
      searchFields: [{ key: 'keyword', label: '关键词' }],
      views: [],
      columns: [],
      data: []
    })
    const schemaForm = mountWithLocale(YSchemaForm, {
      modelValue: {},
      schema: []
    })
    const fieldArray = mountWithLocale(YFieldArray, {
      modelValue: [],
      title: '项目列表'
    })
    const timeline = mountWithLocale(YStatusTimeline, {
      items: []
    })

    expect(savedViews.text()).toContain('已保存视图')
    expect(savedViews.text()).toContain('暂无已保存视图')
    expect(manager.text()).toContain('管理已保存视图')
    expect(resource.text()).toContain('搜索资源')
    expect(resource.text()).toContain('暂无数据')
    expect(schemaForm.text()).toContain('提交')
    expect(schemaForm.text()).toContain('重置')
    expect(fieldArray.text()).toContain('暂无项目')
    expect(fieldArray.text()).toContain('添加项目')
    expect(timeline.findComponent(YStatusTimeline).attributes('aria-label')).toBe('状态时间线')
  })

  it('始终优先采用显式 props 文案', () => {
    const wrapper = mountWithLocale(YSearchForm, {
      modelValue: {},
      fields: [],
      submitText: '立即查询',
      resetText: '恢复条件',
      ariaLabel: '订单查询表单'
    }, 'en-US')
    const form = wrapper.get('form')

    expect(wrapper.text()).toContain('立即查询')
    expect(wrapper.text()).toContain('恢复条件')
    expect(form.attributes('aria-label')).toBe('订单查询表单')
  })
})
