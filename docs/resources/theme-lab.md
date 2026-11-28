---
layout: page
title: 主题工作台
sidebar: false
aside: false
footer: false
---

<script setup>
import { defineAsyncComponent } from 'vue'
const ThemeStudio = defineAsyncComponent(() => import('../.vitepress/components/theme-studio/ThemeStudio.vue'))
</script>

<ThemeStudio>

# 主题工作台 {.studio-title-text}

</ThemeStudio>
