<script setup lang="ts">
import { computed, ref } from 'vue'
import { YButton, YCheckbox, YDrawer, YDropdown, YPopover, YRadioGroup, YSwitch, YTabs } from '@yok-ui/core'

const channels = ['评论', '提及', '成员变更']
const tabs = [{ label: '通知范围', value: 'scope' }, { label: '发送方式', value: 'delivery' }]
const frequencies = [{ label: '即时', value: 'now' }, { label: '每日汇总', value: 'daily' }]
const presets = [{ label: '仅接收提及', value: 'mentions' }, { label: '全部通知', value: 'all' }]
const saved = ref({ channels: ['评论', '提及'], frequency: 'now', muted: false })
const draft = ref({ ...saved.value, channels: [...saved.value.channels] })
const open = ref(false)
const tab = ref('scope')
const all = computed(() => draft.value.channels.length === channels.length)
function edit() {
  draft.value = { ...saved.value, channels: [...saved.value.channels] }
  tab.value = 'scope'
  open.value = true
}
function toggle(channel: string, checked: boolean) {
  draft.value.channels = checked ? [...draft.value.channels, channel] : draft.value.channels.filter(item => item !== channel)
}
function save() {
  saved.value = { ...draft.value, channels: [...draft.value.channels] }
  open.value = false
}
</script>

# 通知偏好

<div class="vp-raw notification-settings">
  <p role="status">{{ saved.channels.join('、') || '未选择通知' }} · {{ saved.frequency === 'now' ? '即时发送' : '每日汇总' }} · {{ saved.muted ? '夜间免打扰' : '全天接收' }}</p>
  <YButton variant="primary" @click="edit">编辑通知偏好</YButton>
  <YDrawer :open="open" title="通知偏好" @close="open = false">
    <YTabs v-model="tab" :tabs="tabs" aria-label="偏好分类">
      <div v-if="tab === 'scope'" class="notification-fields">
        <YCheckbox label="全部通知" :model-value="all" :indeterminate="!all && draft.channels.length > 0" @update:model-value="draft.channels = $event ? [...channels] : []" />
        <YCheckbox v-for="channel in channels" :key="channel" :label="channel" :model-value="draft.channels.includes(channel)" @update:model-value="toggle(channel, $event)" />
        <YDropdown label="快速选择" :items="presets" @select="draft.channels = $event.value === 'mentions' ? ['提及'] : [...channels]" />
      </div>
      <div v-else class="notification-fields">
        <YRadioGroup v-model="draft.frequency" label="发送频率" :options="frequencies" />
        <YSwitch v-model="draft.muted" label="夜间免打扰" description="22:00 至次日 08:00 暂停提醒。" />
        <YPopover trigger-label="查看汇总说明" title="汇总说明" content="每日汇总会把选中的通知合并成一条提醒。"><template #trigger>查看汇总说明</template></YPopover>
      </div>
    </YTabs>
    <template #footer><YButton variant="secondary" @click="open = false">取消</YButton><YButton variant="primary" @click="save">保存设置</YButton></template>
  </YDrawer>
</div>

用方向键切换页签，在「快速选择」里按上下键选择预设。按 Escape 先收起菜单，再按一次退出抽屉。保存后可在本页继续编辑，刷新会恢复示例初始值。

<style scoped>
.notification-fields { display: grid; justify-items: start; gap: 1rem; }
.notification-settings { display: grid; justify-items: start; gap: .75rem; }
</style>
