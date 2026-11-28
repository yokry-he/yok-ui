<script setup lang="ts">
import { computed, ref } from 'vue'
import { YBreadcrumb, YCollapse, YSegmented } from '@yok-ui/core'

const path = [{ label: '资源', href: '/resources/' }, { label: '场景区块', href: '/blocks/' }, { label: '帮助中心' }]
const groups = ['全部', '主题', '表单']
const category = ref('全部')
const expanded = ref<string[]>([])
const questions = [
  { value: 'preview', group: '主题', label: '如何预览自己的主题？', content: '打开外观设置，在「我的主题」中调整主色和风格，即可查看真实组件的效果。' },
  { value: 'density', group: '主题', label: '在哪里调整控件密度？', content: '打开外观设置，在「控件密度」中选择紧凑、标准或舒适。' },
  { value: 'tags', group: '表单', label: '输入中文标签时，什么时候按回车？', content: '先确认候选字，再按一次回车添加标签。在空输入框中按退格可以移除最后一个标签。' }
]
const visible = computed(() => questions.filter(item => category.value === '全部' || item.group === category.value))
</script>

# 帮助中心

<div class="vp-raw help-center">
  <YBreadcrumb :items="path" />
  <YSegmented v-model="category" :options="groups" label="问题分类" block />
  <YCollapse v-model="expanded" :items="visible" accordion />
</div>

用左右方向键切换问题分类，再按 Tab 移至问题标题。回车或空格展开答案，同一时间只展开一项。点击面包屑可以返回资源页或场景区块。

<style scoped>
.help-center { display: grid; gap: 16px; min-width: 0; }
</style>
