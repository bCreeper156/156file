<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FileItem } from '@/types'
import { fileUrl } from '@/api/client'

const props = defineProps<{ item: FileItem }>()

const scale = ref(1)
const rotation = ref(0)
const loadError = ref(false)

const src = computed(() => props.item.thumb || fileUrl(props.item.path, 'thumb'))

function zoom(delta: number) {
  scale.value = Math.min(4, Math.max(0.2, scale.value + delta))
}

function rotate(dir: number) {
  rotation.value = (rotation.value + dir * 90 + 360) % 360
}

function reset() {
  scale.value = 1
  rotation.value = 0
}
</script>

<template>
  <div class="image-viewer">
    <div class="viewer-toolbar">
      <button class="md-icon-btn" title="缩小" @click="zoom(-0.25)">−</button>
      <span class="zoom-level">{{ Math.round(scale * 100) }}%</span>
      <button class="md-icon-btn" title="放大" @click="zoom(0.25)">+</button>
      <button class="md-icon-btn" title="逆时针旋转" @click="rotate(-1)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
      </button>
      <button class="md-icon-btn" title="顺时针旋转" @click="rotate(1)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
      </button>
      <button class="md-icon-btn" title="重置" @click="reset">⟲</button>
    </div>

    <div class="image-stage">
      <img
        v-if="!loadError"
        :src="src"
        :alt="item.name"
        class="image-canvas"
        :style="{
          transform: `scale(${scale}) rotate(${rotation}deg)`,
          transition: 'transform 200ms var(--md-ease-standard)',
        }"
        @error="loadError = true"
      />
      <div v-else class="md-empty">无法加载图片（格式不受支持或文件已损坏）</div>
    </div>

    <div class="image-foot">
      {{ item.name }} · 真实文件预览
    </div>
  </div>
</template>

<style scoped>
.image-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.viewer-toolbar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px;
}

.zoom-level {
  min-width: 52px;
  text-align: center;
  font-size: 13px;
  color: var(--md-sys-color-on-surface-variant);
}

.image-stage {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: auto;
  padding: 16px;
}

.image-canvas {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  user-select: none;
}

.image-foot {
  text-align: center;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  padding: 8px;
}
</style>
