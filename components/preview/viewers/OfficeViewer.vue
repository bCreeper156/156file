<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FileItem } from '@/types'
import { fileUrl } from '@/api/client'

const props = defineProps<{ item: FileItem; online: boolean }>()

const provider = ref<'office' | 'google'>('office')

/** 外部嵌入 URL 模式（策划文档 7.3） */
const embedUrl = computed(() => {
  const publicUrl = `https://example.com/api/file/${encodeURIComponent(props.item.path)}`
  return provider.value === 'office'
    ? `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(publicUrl)}`
    : `https://docs.google.com/viewer?url=${encodeURIComponent(publicUrl)}&embedded=true`
})

/** 离线降级：真实文件下载引导 */
const downloadUrl = computed(() => fileUrl(props.item.path, 'download'))

watch(
  () => props.online,
  (online) => {
    if (!online) provider.value = 'office'
  },
)
</script>

<template>
  <div class="office-viewer">
    <template v-if="online">
      <div class="office-toolbar">
        <span class="office-tip">
          ⚠️ 外部嵌入预览需要文件具有公网可访问 URL（穿透层暴露 + token）
        </span>
        <div class="provider-switch">
          <button
            class="provider-btn"
            :class="{ on: provider === 'office' }"
            @click="provider = 'office'"
          >
            Office Online
          </button>
          <button
            class="provider-btn"
            :class="{ on: provider === 'google' }"
            @click="provider = 'google'"
          >
            Google Docs
          </button>
        </div>
      </div>
      <iframe
        :key="embedUrl"
        :src="embedUrl"
        class="office-frame"
        title="Office 在线预览"
        loading="lazy"
      />
    </template>

    <div v-else class="offline-panel">
      <div class="md-empty">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        <div style="font-size:15px;font-weight:600">当前离线 / 局域网模式</div>
        <div style="font-size:13px;margin-top:4px;max-width:320px">
          外部嵌入需要公网可访问的 URL。当前已提供本地文件下载，可用 Office 打开。
        </div>
        <a :href="downloadUrl" class="download-link" :download="item.name">下载「{{ item.name }}」</a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.office-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.office-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  flex-wrap: wrap;
}

.office-tip {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.provider-switch {
  display: inline-flex;
  gap: 2px;
  background: var(--md-sys-color-surface-container-high);
  border-radius: 20px;
  padding: 2px;
}

.provider-btn {
  height: 30px;
  padding: 0 14px;
  border: none;
  border-radius: 18px;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 12px;
  cursor: pointer;
  transition: all 150ms var(--md-ease-standard);
}

.provider-btn.on {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  font-weight: 600;
}

.office-frame {
  flex: 1;
  border: none;
  width: 100%;
  min-height: 0;
}

.offline-panel {
  flex: 1;
  overflow: auto;
  padding: 24px;
  max-width: 900px;
  margin: 0 auto;
  width: 100%;
}

.download-link {
  margin-top: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 20px;
  border-radius: 20px;
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: transform 150ms var(--md-ease-standard), box-shadow 150ms var(--md-ease-standard);
}

.download-link:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(103, 80, 164, 0.35);
}
</style>
