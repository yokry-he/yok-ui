<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { YAlert, YButton, YInput, YProgress, YResult } from '@yok-ui/core'

const names = ref(['设计规范', '图标清单', ''])
const checked = ref(0)
const invalid = ref(false)
const showHint = ref(true)
const region = ref<HTMLElement>()
const complete = computed(() => checked.value === names.value.length)
const percentage = computed(() => checked.value / names.value.length * 100)
async function focusControl(selector: string) {
  await nextTick()
  region.value?.querySelector<HTMLElement>(selector)?.focus()
}
function validate() {
  const missing = names.value.findIndex(name => !name.trim())
  invalid.value = missing !== -1
  checked.value = invalid.value ? missing : names.value.length
  focusControl(invalid.value ? '#validation-resource-name' : '[data-validation-reset]')
}
function handleNameKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  validate()
}
function reset() {
  names.value = ['设计规范', '图标清单', '']
  checked.value = 0
  invalid.value = false
  showHint.value = true
  focusControl('[data-validation-start]')
}
function dismiss() {
  showHint.value = false
  focusControl('[data-validation-start]')
}
</script>

# 资料校验

<div ref="region" class="vp-raw validation-demo">
  <YAlert v-if="showHint && !invalid && !complete" title="待校验的资料" closable @close="dismiss">
    检查三条示例资料的名称，补齐缺失信息后可以继续。
  </YAlert>
  <YProgress label="资料校验进度" :value="percentage" :tone="complete ? 'success' : 'primary'" />
  <YButton v-if="!invalid && !complete" class="validation-demo__start" data-validation-start variant="primary" @click="validate">开始校验</YButton>
  <template v-if="invalid">
    <YInput id="validation-resource-name" v-model="names[2]" label="第三条资料名称" placeholder="输入资料名称" @keydown="handleNameKeydown" />
    <YAlert tone="warning" role="alert" title="第三条资料缺少名称" :show-icon="false">
      前两条已通过。请填写最后一条的名称，再次校验。
      <template #action><YButton variant="secondary" @click="validate">重新校验</YButton></template>
    </YAlert>
  </template>
  <YResult v-if="complete" status="success" title="三条资料均已通过" :subtitle="'最后校验的资料：' + names[2].trim()" aria-label="资料校验结果">
    <YButton variant="secondary" data-validation-reset @click="reset">重新开始</YButton>
  </YResult>
</div>

本页使用本地示例资料。点击「开始校验」，补齐名称后按回车，或点击「重新校验」查看结果。切换主题时可以继续编辑。

<style scoped>
.validation-demo { display: grid; gap: 16px; min-width: 0; }
.validation-demo__start { justify-self: start; }
</style>
