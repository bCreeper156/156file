<script setup lang="ts">
import { computed } from 'vue'
import type { FileItem } from '@/types'
import { fileUrl } from '@/api/client'

const props = defineProps<{ item: FileItem }>()

/** 真实 PDF：浏览器内核直接渲染（Chrome/Edge 内置 PDF 查看器） */
const src = computed(() => fileUrl(props.item.path, 'file'))
</script>

<template>
  <div class="pdf-viewer">
    <iframe :src="src" class="pdf-frame" title="PDF 预览" />
    <div class="pdf-foot">浏览器内置 PDF 渲染 · 若无法显示，请使用右上角下载后查看</div>
  </div>
</template>

<style scoped>
.pdf-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.pdf-frame {
  flex: 1;
  border: none;
  width: 100%;
  min-height: 0;
  background: var(--md-sys-color-surface-container-low);
}

.pdf-foot {
  text-align: center;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  padding: 10px;
  border-top: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
}
</style>
