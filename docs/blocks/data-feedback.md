<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { YButton, YDatePicker, YEmpty, YInput, YLoading, YNotification, YPagination, YSkeleton, YTree, YUpload, type YUploadFile } from '@yok-ui/core'

const folders = [{ key: 'all', label: '全部资料', children: [
  { key: 'design', label: '设计稿' }, { key: 'notes', label: '会议记录' }, { key: 'archive', label: '归档' }
] }]
const samples = [
  { name: '导航设计稿', folder: 'design', date: '2026-11-20' },
  { name: '图标清单', folder: 'design', date: '2026-11-19' },
  { name: '评审纪要', folder: 'notes', date: '2026-11-19' },
  { name: '交互标注', folder: 'design', date: '2026-11-18' }
]
const rows = ref<typeof samples>([])
const files = ref<YUploadFile[]>([])
const folder = ref('all')
const query = ref('')
const date = ref('')
const page = ref(1)
const busy = ref(true)
const failed = ref(false)
const hasLoaded = ref(false)
let timer: ReturnType<typeof setTimeout>
function refresh(simulateFailure = false) {
  clearTimeout(timer)
  busy.value = true
  failed.value = false
  timer = setTimeout(() => {
    busy.value = false
    failed.value = simulateFailure
    if (!simulateFailure) {
      rows.value = samples
      hasLoaded.value = true
    }
  }, 550)
}
onMounted(() => refresh())
onBeforeUnmount(() => clearTimeout(timer))
const scoped = computed(() => rows.value.filter(row => folder.value === 'all' || row.folder === folder.value))
const filtered = computed(() => scoped.value.filter(row => row.name.includes(query.value.trim()) && (!date.value || row.date === date.value)))
const visible = computed(() => filtered.value.slice((page.value - 1) * 2, page.value * 2))
watch([query, date, folder], () => { page.value = 1 })
function clearFilters() {
  query.value = ''
  date.value = ''
}
</script>

# 资料库

<div class="vp-raw library-demo">
  <YTree v-model:selected-key="folder" :nodes="folders" :default-expanded-keys="['all']" aria-label="资料目录" />
  <div class="library-fields">
    <YInput v-model="query" label="搜索资料" placeholder="输入资料名称" />
    <YDatePicker v-model="date" label="更新日期" clearable />
  </div>
  <div class="library-tools">
    <YButton :disabled="busy" @click="refresh()">刷新资料</YButton>
    <YButton :disabled="busy" @click="refresh(true)">模拟刷新失败</YButton>
  </div>
  <YNotification v-if="failed" tone="danger" role="alert" title="资料刷新失败" :closable="false">
    上次加载的资料仍可查看。<YButton @click="refresh()">重试</YButton>
  </YNotification>
  <div v-if="!hasLoaded" class="library-results">
    <YLoading text="正在读取资料…" />
    <YSkeleton :rows="2" size="lg" />
  </div>
  <div v-else class="library-results">
    <YLoading v-if="busy" text="正在刷新资料…" />
    <ul v-if="visible.length" class="library-list">
      <li v-for="row in visible" :key="row.name" class="library-row"><strong>{{ row.name }}</strong><time :datetime="row.date">{{ row.date }}</time></li>
    </ul>
    <YEmpty v-else-if="!scoped.length" title="这个目录还没有资料" description="可以到全部资料中继续浏览。"><YButton @click="folder = 'all'">查看全部资料</YButton></YEmpty>
    <YEmpty v-else title="没有匹配的资料" description="试试其他名称或日期。"><YButton @click="clearFilters">清除筛选</YButton></YEmpty>
    <YPagination v-model:page="page" :total="filtered.length" :page-size="2" hide-on-single-page />
  </div>
  <YUpload v-model="files" label="本地附件" button-label="选择附件" description="附件仅在本页预览，可随时移除。" multiple />
</div>

展开「全部资料」可切换目录。选择「归档」查看空目录，搜索不存在的名称可查看无结果状态。「模拟刷新失败」会保留当前页和筛选条件，点击「重试」即可重新加载示例数据。

<style scoped>
.library-demo, .library-results { display: grid; gap: 1rem; min-width: 0; }
.library-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .75rem; }
.library-tools, .library-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.library-row { justify-content: space-between; padding: .75rem; border-bottom: 1px solid var(--yok-color-border); }
.library-list { list-style: none; padding: 0; margin: 0; }
</style>
