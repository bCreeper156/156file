<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FileItem } from '@/types'
import { fileUrl } from '@/api/client'

const props = defineProps<{ item: FileItem }>()

const loading = ref(true)
const playError = ref(false)

/** 真实视频流（后端 Range 请求，支持拖动进度） */
const src = computed(() => fileUrl(props.item.path, 'file'))
const mime = computed(() => {
  const map: Record<string, string> = {
    mp4: 'video/mp4',
    m4v: 'video/mp4',
    webm: 'video/webm',
    mkv: 'video/x-matroska',
    avi: 'video/x-msvideo',
    mov: 'video/quicktime',
    wmv: 'video/x-ms-wmv',
  }
  return map[props.item.ext] || 'video/mp4'
})
</script>

<template>
  <div class="video-viewer">
    <div class="video-stage">
      <div v-if="loading && !playError" class="md-empty">
        <div class="md-skeleton" style="width: 640px; max-width: 90%; height: 360px" />
      </div>
      <div v-if="playError" class="md-empty">
        无法播放该文件（编码不受浏览器支持或文件已损坏），可下载后使用本地播放器。
      </div>
      <video
        v-show="!loading && !playError"
        controls
        preload="metadata"
        class="video-player"
        :src="src"
        :type="mime"
        @loadeddata="loading = false"
        @error="playError = true"
      >
        您的浏览器不支持 HTML5 视频播放。
      </video>
    </div>
    <div class="video-foot">{{ item.name }}</div>
  </div>
</template>

<style scoped>
.video-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.video-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 24px;
}

.video-player {
  max-width: min(960px, 100%);
  max-height: calc(100vh - 200px);
  width: 100%;
  border-radius: 16px;
  background: #000;
  outline: none;
}

.video-foot {
  text-align: center;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  padding: 8px;
}
</style>
