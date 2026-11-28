<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { YButton, YInputNumber, YInputTag, YTextarea } from '@yok-ui/core'

const quantity = ref<number | null>(2)
const tags = ref<string[]>(['设计'])
const note = ref('')
const tagError = ref('')
const noteError = ref('')
const quantityError = ref('')
const result = ref('')
const form = ref<HTMLFormElement>()
async function save() {
  quantityError.value = quantity.value === null ? '请输入发布份数。' : ''
  noteError.value = note.value.trim() ? '' : '请填写发布说明。'
  if (quantityError.value || noteError.value || tagError.value) {
    result.value = ''
    await nextTick()
    form.value?.querySelector<HTMLElement>('input[aria-invalid="true"], textarea[aria-invalid="true"]')?.focus()
    return
  }
  result.value = '已保存：' + quantity.value + ' 份 · ' + (tags.value.join('、') || '无标签') + ' · ' + note.value.trim()
}
</script>

# 发布设置

<form ref="form" class="vp-raw publish-settings" @submit.prevent="save">
  <div class="publish-settings__row">
    <YInputNumber v-model="quantity" label="发布份数" :min="1" :max="9" :error="quantityError" @update:model-value="quantityError = ''" />
    <YInputTag v-model="tags" label="内容标签" :max="4" :error="tagError" placeholder="输入后按回车添加" @invalid="tagError = $event.message" @update:input-value="tagError = ''" @change="tagError = ''" />
  </div>
  <YTextarea v-model="note" label="发布说明" helper="说明本次发布的内容和变更。" :error="noteError" @update:model-value="noteError = ''" />
  <YButton native-type="submit" variant="primary">保存设置</YButton>
  <p v-if="result" class="publish-settings__result" role="status">{{ result }}</p>
</form>

用方向键调整份数，输入中文标签后按回车确认。在空输入框按退格可移除最后一个标签。设置保存在当前页面中，刷新后恢复示例初始值。

<style scoped>
.publish-settings { display: grid; gap: 16px; min-width: 0; }
.publish-settings__row { display: grid; align-items: start; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 16px; }
.publish-settings > .yok-button { justify-self: start; }
.publish-settings__result { margin: 0; color: var(--yok-color-text); overflow-wrap: anywhere; }
</style>
