<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ApiRow } from '../data/componentRegistry'

type ApiKind = 'props' | 'slots' | 'events' | 'methods' | 'types'

const props = withDefaults(defineProps<{
  rows?: ApiRow[]
  kind?: ApiKind
  title?: string
  searchable?: boolean
  anchorId?: string
  aliases?: string[]
}>(), {
  rows: () => [],
  kind: 'props',
  title: '',
  searchable: true,
  anchorId: '',
  aliases: () => []
})

const query = ref('')

const kindLabels: Record<ApiKind, { title: string; firstColumn: string; empty: string }> = {
  props: {
    title: '属性 Props',
    firstColumn: '属性',
    empty: '当前组件暂未登记 props。'
  },
  events: {
    title: '事件 Events',
    firstColumn: '事件',
    empty: '当前组件暂未登记 events。'
  },
  methods: {
    title: '方法 Methods',
    firstColumn: '方法',
    empty: '当前组件暂未登记 methods。'
  },
  slots: {
    title: '插槽 Slots',
    firstColumn: '插槽',
    empty: '当前组件暂未登记 slots。'
  },
  types: {
    title: '类型 Types',
    firstColumn: '名称',
    empty: '当前组件暂未登记 types。'
  }
}

const apiTitle = computed(() => props.title || kindLabels[props.kind].title)
const apiAnchorId = computed(() => props.anchorId || `api-${props.kind}`)
const normalizedQuery = computed(() => query.value.trim().toLowerCase())
const filteredRows = computed(() => {
  if (!normalizedQuery.value) {
    return props.rows
  }

  return props.rows.filter((row) => {
    return [row.name, row.type, row.defaultValue, row.description]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(normalizedQuery.value))
    })
})
function normalizeAnchorToken(value: string) {
  return value
    .replace(/^@/, '')
    .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

function getRowAnchorId(row: ApiRow) {
  return `${apiAnchorId.value}-${normalizeAnchorToken(row.name)}`
}

function getRowAnchorAliases(row: ApiRow) {
  const rowToken = normalizeAnchorToken(row.name)

  return props.aliases.map((alias) => `${alias}-${rowToken}`)
}

</script>

<template>
  <section class="api-table" :id="apiAnchorId" :aria-label="apiTitle">
    <span
      v-for="alias in aliases"
      :id="alias"
      :key="alias"
      class="api-table__anchor-alias"
      aria-hidden="true"
    />
    <div class="api-table__header">
      <div class="api-table__heading">
        <p class="api-table__eyebrow">API {{ kind }}</p>
        <h3>{{ apiTitle }}</h3>
      </div>
      <label v-if="searchable && rows.length > 4" class="api-table__search">
        <span>搜索 {{ apiTitle }}</span>
        <input v-model="query" type="search" :placeholder="`搜索 ${apiTitle}...`" />
      </label>
    </div>

    <div v-if="rows.length && filteredRows.length" class="docs-table-wrap api-table__wrap">
    <table>
      <thead>
        <tr>
          <th>{{ kindLabels[kind].firstColumn }}</th>
          <th>类型</th>
          <th v-if="kind === 'props'">默认值</th>
          <th>说明</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in filteredRows" :id="getRowAnchorId(row)" :key="row.name" class="api-table__row">
          <td class="api-table__name">
            <span
              v-for="alias in getRowAnchorAliases(row)"
              :id="alias"
              :key="alias"
              class="api-table__anchor-alias"
              aria-hidden="true"
            />
            <code>{{ row.name }}</code>
            <span v-if="row.required" class="docs-required">必填</span>
            <a class="api-table__row-anchor" :href="`#${getRowAnchorId(row)}`" :aria-label="`链接到 ${row.name}`">#</a>
          </td>
          <td class="api-table__type"><code>{{ row.type }}</code></td>
          <td v-if="kind === 'props'" class="api-table__default">
            <code>{{ row.defaultValue ?? '-' }}</code>
          </td>
          <td class="api-table__description">{{ row.description }}</td>
        </tr>
      </tbody>
    </table>
  </div>
    <div v-else class="api-table__empty" role="status">
      <strong>{{ rows.length ? '没有匹配的 API 行' : kindLabels[kind].empty }}</strong>
      <span>{{ rows.length ? '换一个关键词，或清空搜索继续查看。' : '后续补充结构化 API 数据后会自动显示。' }}</span>
    </div>
  </section>
</template>
