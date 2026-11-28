import type { ThemeStudioPreviewContent } from '../../../theme-studio/previewRegistry'

const zh = {
  brand: '山间手记', headline: '给每一次观察，留一页空间。', description: '在一份共享手记里整理沿途的颜色、素材与灵感。',
  explore: '浏览手记', install: '安装指南', features: '工作区', field: '手记名称', note: '林地观察', alternate: '海岸采样',
  save: '保存手记', saved: '手记已保存', error: '请输入手记名称', hint: '在工作区中共享这份手记。',
  options: '选择手记', guide: '使用指南', example: '交互示例', outline: '本页目录', code: '示例代码',
  state: '状态', published: '已发布', draft: '草稿', dialog: '手记详情', dismiss: '完成', loading: '正在读取手记',
  summary: '整理灵感', summaryText: '为观察记录添加标签，按主题整理成册。', share: '协作记录', shareText: '将同一份手记分享给同行者。',
  purpose: '用途', overview: '概览', history: '记录', author: '林岚', status: '发布状态'
}
type PreviewCopy = typeof zh

const en: PreviewCopy = {
  brand:'Field Notes', headline:'A place for every observation.', description:'Collect colours, materials and ideas from the trail in a shared notebook.',
  explore:'Browse notes', install:'Installation', features:'Workspace', field:'Notebook name', note:'Woodland survey', alternate:'Coastal samples',
  save:'Save note', saved:'Notebook saved', error:'Enter a notebook name', hint:'Share this notebook with your workspace.',
  options:'Choose a notebook', guide:'User guide', example:'Interactive example', outline:'On this page', code:'Example code',
  state:'State', published:'Published', draft:'Draft', dialog:'Notebook details', dismiss:'Done', loading:'Loading notebooks',
  summary:'Organise ideas', summaryText:'Tag each observation and collect related notes.', share:'Work together', shareText:'Share your notebook with field partners.',
  purpose:'Purpose', overview:'Overview', history:'History', author:'Lin Lan', status:'Publication status'
}
const ja: PreviewCopy = {
  brand:'森の手帖', headline:'観察のひとつひとつを、一枚の記録に。', description:'旅で出会った色や素材、ひらめきを共有の手帖にまとめましょう。',
  explore:'手帖を見る', install:'インストール', features:'作業スペース', field:'手帖の名前', note:'森の観察', alternate:'海岸の採集',
  save:'手帖を保存', saved:'手帖を保存しました', error:'手帖の名前を入力してください', hint:'作業スペースでこの手帖を共有します。',
  options:'手帖を選択', guide:'利用ガイド', example:'操作例', outline:'このページの目次', code:'コード例',
  state:'状態', published:'公開済み', draft:'下書き', dialog:'手帖の詳細', dismiss:'完了', loading:'手帖を読み込み中',
  summary:'観察を整理', summaryText:'記録にタグを付けてテーマ別にまとめます。', share:'共同で記録', shareText:'同じ手帖を仲間と共有できます。',
  purpose:'用途', overview:'概要', history:'履歴', author:'林 蘭', status:'公開状態'
}

export function previewLanguage(content?: ThemeStudioPreviewContent) {
  return content === 'en-US' || content === 'ja-JP' ? content : 'zh-CN'
}

export function previewCopy(content?: ThemeStudioPreviewContent): PreviewCopy {
  if (content === 'en-US') return en
  if (content === 'ja-JP') return ja
  if (content === 'long-text') return {
    ...zh, headline: '从沿海潮间带到山地森林，一份跨季节、多地点的自然观察与素材整理手记',
    description: '本手记汇集多个观测点的记录，包含不同语言的标注，以及用于窄屏测试的超长连续编号 FieldObservationNotebookForSeasonalLandscapeDocumentation2026。',
    note: '西南山地森林长期生态观察与多样性样本汇总手记（修订版）',
    alternate: '北部海岸潮间带低潮期多地点样本采集与现场观察记录（第二册）',
    save: '保存当前手记并更新工作区记录'
  }
  return zh
}
