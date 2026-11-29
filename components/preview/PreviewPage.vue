<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import type { FileItem } from '@/types'
import { fetchFiles, fetchItem } from '@/api/files'
import { fileUrl, triggerDownload } from '@/api/client'
import { AUDIO_EXTS, formatSize, formatTime, fileIcon, parentPath } from '@/utils/format'
import { defaultViewer } from '@/viewers/registry'

/** 156 Markdown Editor 官方下载页（releases） */
const MD_EDITOR_URL = 'https://github.com/bCreeper156/156-Markdown-Editor/releases'
/** 视为 Markdown 的扩展名 */
const MD_EXTS = ['md', 'markdown']
import ImageViewer from './viewers/ImageViewer.vue'
import MarkdownViewer from './viewers/MarkdownViewer.vue'
import MonacoViewer from './viewers/MonacoViewer.vue'
import VideoViewer from './viewers/VideoViewer.vue'
import AudioViewer from './viewers/AudioViewer.vue'
import TextViewer from './viewers/TextViewer.vue'
import OfficeViewer from './viewers/OfficeViewer.vue'
import PdfViewer from './viewers/PdfViewer.vue'

const route = useRoute()
const router = useRouter()

const item = ref<FileItem | null>(null)
const loading = ref(true)
const viewer = computed(() => (item.value ? defaultViewer(item.value.ext) : 'download'))
const isOnline = computed(() => navigator.onLine)
const message = useMessage()

/** 是否 Markdown 文件 */
function isMarkdown(ext: string): boolean {
  return MD_EXTS.includes(ext.toLowerCase())
}

/** 音频播放列表：当前文件所在文件夹内的全部可播音频（支持"音乐软件"式连续播放） */
const playlist = ref<FileItem[]>([])

/** 路由参数即真实路径（encodeURIComponent 编码） */
async function load() {
  loading.value = true
  item.value = null
  playlist.value = []
  try {
    const p = decodeURIComponent(route.params.fileId as string)
    item.value = await fetchItem(p)
    if (item.value && AUDIO_EXTS.includes(item.value.ext)) {
      playlist.value = await loadSiblingAudios(item.value.path)
    }
  } finally {
    loading.value = false
  }
}

/** 获取同一文件夹下的其他音频（失败则退化为仅当前这一首） */
async function loadSiblingAudios(path: string): Promise<FileItem[]> {
  try {
    const files = await fetchFiles(parentPath(path))
    return files.filter((f) => f.type === 'file' && AUDIO_EXTS.includes(f.ext))
  } catch {
    return []
  }
}

function goBack() {
  router.back()
}

function download() {
  const f = item.value
  if (!f) return
  // Markdown：下载前提示推荐使用 156 Markdown Editor 打开（含超链接），随后立即开始下载
  if (isMarkdown(f.ext)) {
    message.info(
      () =>
        h('span', [
          '推荐下载后使用 ',
          h(
            'a',
            {
              href: MD_EDITOR_URL,
              target: '_blank',
              rel: 'noopener noreferrer',
              style: 'color: var(--md-sys-color-primary); font-weight: 700; text-decoration: underline;',
            },
            '156 Markdown Editor',
          ),
          ' 打开',
        ]),
      { duration: 6000 },
    )
  }
  triggerDownload(fileUrl(f.path, 'download'), f.name)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') goBack()
}

watch(() => route.params.fileId, load, { immediate: true })
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="preview-page">
    <header class="preview-head">
      <button class="md-icon-btn" title="返回（Esc）" @click="goBack">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </button>
      <span v-if="item" class="head-icon">{{ fileIcon(item.ext, item.type) }}</span>
      <h1 class="head-title ellipsis" :title="item?.name">{{ item?.name ?? '文件不存在' }}</h1>
      <div class="head-actions">
        <a v-if="item" class="download-link" href="#" @click.prevent="download">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          下载
        </a>
      </div>
    </header>

    <main class="preview-body">
      <div v-if="loading" class="md-empty">
        <div class="md-skeleton" style="width: 420px; max-width: 80%; height: 320px" />
      </div>
      <div v-else-if="!item" class="md-empty">
        <div>无法找到该文件，可能已被移动或删除</div>
        <button class="md-icon-btn" @click="goBack">返回</button>
      </div>

      <template v-else>
        <ImageViewer v-if="viewer === 'image'" :item="item" />
        <PdfViewer v-else-if="viewer === 'pdf'" :item="item" />
        <MarkdownViewer v-else-if="viewer === 'markdown'" :item="item" />
        <MonacoViewer v-else-if="viewer === 'monaco'" :item="item" />
        <VideoViewer v-else-if="viewer === 'video'" :item="item" />
        <AudioViewer v-else-if="viewer === 'audio'" :item="item" :playlist="playlist" />
        <TextViewer v-else-if="viewer === 'text'" :item="item" />
        <OfficeViewer
          v-else-if="viewer === 'office'"
          :item="item"
          :online="isOnline"
        />
        <div v-else class="md-empty">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
          </svg>
          <div>
            <div style="font-size:15px;font-weight:600">此文件类型不支持在线预览</div>
            <div style="font-size:13px;margin-top:4px">请下载后使用本地程序打开</div>
          </div>
          <button class="download-big" @click="download">下载文件</button>
        </div>
      </template>
    </main>

    <footer v-if="item" class="preview-foot">
      <span>{{ formatSize(item.size) }}</span>
      <span>| {{ formatTime(item.mtime) }}</span>
      <span class="foot-sep" />
      <span class="foot-path ellipsis" :title="item.path">{{ item.path }}</span>
      <span class="foot-sep" />
      <button class="md-icon-btn" title="下载" @click="download">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
      </button>
    </footer>
  </div>
</template>

<style scoped>
.preview-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--md-sys-color-background);
}

.preview-head {
  height: var(--md-topbar-height);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface);
  flex-shrink: 0;
}

.head-icon {
  font-size: 20px;
}

.head-title {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
  margin: 0;
}

.download-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--md-sys-color-primary);
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 20px;
}

.download-link:hover {
  background: var(--md-sys-color-primary-container);
}

.preview-body {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

.preview-foot {
  height: var(--md-bottombar-height);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  border-top: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  flex-shrink: 0;
}

.foot-sep {
  flex: 1;
}

.foot-path {
  max-width: 40%;
}

.download-big {
  margin-top: 12px;
  height: 44px;
  padding: 0 28px;
  border: none;
  border-radius: 20px;
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 150ms var(--md-ease-standard), box-shadow 150ms var(--md-ease-standard);
}

.download-big:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(103, 80, 164, 0.35);
}
</style>
