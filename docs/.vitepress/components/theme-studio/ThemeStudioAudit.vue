<script setup lang="ts">
import { YButton } from '@yok-ui/core'
import type { useThemeStudio } from '../../theme-studio/useThemeStudio'
type Studio = ReturnType<typeof useThemeStudio>
defineProps<{ studio: Studio }>()
defineEmits<{ locate: [issue: Studio['audit']['value']['issues'][number]] }>()
const severityNames = { error: '错误', warning: '警告', suggestion: '建议' }
</script>

<template>
  <div class="studio-fields" aria-live="polite">
    <div class="studio-score">
      <strong class="studio-score__value">{{ studio.audit.value.score }}</strong><span>/ 100 分</span>
    </div>
    <p v-if="!studio.audit.value.issues.length" class="studio-note">当前预设通过全部审计项。</p>
    <ul v-else class="studio-issues">
      <li v-for="issue in studio.audit.value.issues" :key="issue.code + issue.tokenPath" class="studio-issue">
        <span class="studio-issue__level">{{ severityNames[issue.severity] }}</span>
        <strong>{{ issue.message }}</strong>
        <p class="studio-note">{{ issue.suggestion }}</p>
        <YButton size="sm" variant="secondary" @click="$emit('locate', issue)">定位问题</YButton>
      </li>
    </ul>
  </div>
</template>
