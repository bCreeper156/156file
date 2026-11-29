<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSearchStore } from '@/stores/useSearchStore'
import type { SearchFilter } from '@/stores/useSearchStore'
import { fileUrl, triggerDownload } from '@/api/client'
import { defaultViewer } from '@/viewers/registry'
import { formatSize, fileIcon } from '@/utils/format'

const searchStore = useSearchStore()
const router = useRouter()

const inputRef = ref<HTMLInputElement | null>(null)
let debounceTimer: number | undefined

const filterOptions: { key: SearchFilter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'image', label: '图片' },
  { key: 'video', label: '视频' },
  { key: 'doc', label: '文档' },
  { key: 'code', label: '代码' },
  { key: 'audio', label: '音频' },
]

/** 输入即搜，debounce 200ms（策划文档 5.2） */
function onInput() {
  window.clearTimeout(debounceTimer)
  debounceTimer = window.setTimeout(() => {
    searchStore.run()
  }, 200)
}

function toggleFilter(key: SearchFilter) {
  const filters = new Set(searchStore.filters)
  if (key === 'all') {
    searchStore.filters = ['all']
    return
  }
  filters.delete('all')
  if (filters.has(key)) filters.delete(key)
  else filters.add(key)
  if (filters.size === 0) filters.add('all')
  searchStore.filters = [...filters]
}

/** 索引仍在后台建立（结果可能不完整，store 会自动补查） */
const indexBuilding = computed(() => !!searchStore.indexMeta?.partial)
const indexSizeText = computed(() => (searchStore.indexMeta?.size ?? 0).toLocaleString())

/** 点击结果：文件夹 → 定位；可预览文件 → 预览；仅下载类型 → 直接下载 */
function onResultClick(item: { type: string; path: string; id: string }) {
  if (item.type === 'folder') {
    router.push({ path: '/', query: { path: item.path } })
    searchStore.closeOverlay()
    return
  }
  const ext = item.path.split('.').pop()?.toLowerCase() ?? ''
  if (defaultViewer(ext) === 'download') {
    triggerDownload(fileUrl(item.path, 'download'))
    searchStore.closeOverlay()
    return
  }
  router.push(`/preview/${encodeURIComponent(item.id)}`)
}

/**
 * 删除单条搜索记录。
 * 注意：直接改写 store 上始终存在的 history 状态并同步 localStorage，
 * 不依赖 store 新增方法（规避 dev HMR 下旧 store 实例缺少方法导致点删无效）。
 */
function removeHistoryItem(kw: string) {
  searchStore.history = searchStore.history.filter((h) => h !== kw)
  localStorage.setItem('156file:search-history', JSON.stringify(searchStore.history))
}

/** 清空全部搜索记录，理由同上。 */
function clearHistoryItems() {
  searchStore.history = []
  localStorage.removeItem('156file:search-history')
}

function onOpenEvent() {
  searchStore.openOverlay()
}

onMounted(() => {
  document.addEventListener('156file:open-search', onOpenEvent)
})

onUnmounted(() => {
  document.removeEventListener('156file:open-search', onOpenEvent)
  window.clearTimeout(debounceTimer)
})

watch(
  () => searchStore.open,
  async (open) => {
    if (open) {
      await nextTick()
      inputRef.value?.focus()
    }
  },
)

/**
 * 过滤结果（按筛选 chip）。
 * 后端即使无命中也会返回“1 个空 items 的分组”，故这里统一：
 *  - 兼容 null/非数组（防御后端返回异常）；
 *  - 始终剔除无条目的空分组，使“是否还有可见结果”可用分组数判断。
 */
function filteredGroups() {
  const raw = Array.isArray(searchStore.groups) ? searchStore.groups : []
  const filters = searchStore.filters
  if (filters.includes('all')) return raw.filter((g) => g.items && g.items.length > 0)
  const extMap: Record<string, string[]> = {
    image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'],
    video: ['mp4', 'webm', 'mkv', 'avi', 'mov'],
    audio: ['mp3', 'flac', 'wav', 'aac'],
    doc: ['md', 'markdown', 'txt', 'log', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'epub'],
    code: ['js', 'ts', 'py', 'rs', 'go', 'c', 'cpp', 'json', 'css', 'html', 'vue'],
  }
  const allowed = new Set(filters.flatMap((f) => extMap[f] ?? []))
  return raw
    .map((g) => ({ ...g, items: g.items.filter((it) => allowed.has(it.ext)) }))
    .filter((g) => g.items.length > 0)
}

/** 高亮匹配文字（转义 HTML 防注入） */
function highlight(text: string, keyword: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const t = esc(text)
  const k = esc(keyword)
  const idx = t.toLowerCase().indexOf(k.toLowerCase())
  if (idx === -1) return t
  return `${t.slice(0, idx)}<mark>${t.slice(idx, idx + k.length)}</mark>${t.slice(idx + k.length)}`
}
</script>

<template>
  <Teleport to="body">
    <Transition name="search-overlay">
      <div v-if="searchStore.open" class="search-overlay" @keydown.esc="searchStore.closeOverlay()">
        <div class="search-head">
          <button class="md-icon-btn" title="关闭" @click="searchStore.closeOverlay()">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <div class="search-input-wrap">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref="inputRef"
              v-model="searchStore.keyword"
              class="search-input"
              placeholder="搜索文件或内容…"
              @input="onInput"
            />
            <button v-if="searchStore.keyword" class="clear-btn" @click="searchStore.keyword = ''; searchStore.groups = []">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <button class="md-icon-btn" title="关闭" @click="searchStore.closeOverlay()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="search-body">
          <div class="filter-row">
            <button
              v-for="opt in filterOptions"
              :key="opt.key"
              class="filter-chip"
              :class="{ on: searchStore.filters.includes(opt.key) }"
              @click="toggleFilter(opt.key)"
            >
              {{ opt.label }}
            </button>
          </div>

          <div v-if="indexBuilding && filteredGroups().length > 0" class="index-hint">
            <span class="index-dot" />
            文件索引构建中（已收录 {{ indexSizeText }} 项），结果会随索引实时补全
          </div>

          <div v-if="searchStore.searching" class="search-state">
            <p class="scan-hint">正在检索本地文件索引…</p>
            <div class="md-skeleton" style="height: 56px; margin-bottom: 10px" />
            <div class="md-skeleton" style="height: 56px; margin-bottom: 10px" />
            <div class="md-skeleton" style="height: 56px" />
          </div>

          <div
            v-else-if="!searchStore.searching && searchStore.keyword && filteredGroups().length === 0 && !indexBuilding"
            class="search-state"
          >
            <p class="empty-title">您搜索的文件「{{ searchStore.keyword }}」不存在</p>
            <p class="empty-sub">请检查文件名拼写或尝试其他关键词</p>
          </div>

          <div
            v-else-if="!searchStore.searching && searchStore.keyword && indexBuilding"
            class="search-state"
          >
            <p class="empty-title">文件索引正在构建中</p>
            <p class="empty-sub">
              已收录 {{ indexSizeText }} 项，暂未匹配到「{{ searchStore.keyword }}」，稍候会自动补全
            </p>
          </div>

          <template v-for="group in filteredGroups()" :key="group.title">
            <div class="group-head">
              <span>── {{ group.title }}</span>
              <span class="engine-badge">{{ group.engine }} {{ group.latency }}</span>
            </div>
            <div
              v-for="item in group.items"
              :key="item.id"
              class="result-item"
              @click="onResultClick(item)"
            >
              <span class="result-icon">{{ fileIcon(item.ext, item.type) }}</span>
              <div class="result-main">
                <div class="result-name">
                  <span v-if="group.matchedText" v-html="highlight(item.name, group.matchedText)" />
                  <template v-else>{{ item.name }}</template>
                </div>
                <div class="result-path ellipsis">{{ item.path }}</div>
              </div>
              <span v-if="group.matchCount" class="match-badge">匹配 × {{ group.matchCount }}</span>
              <span v-else-if="item.size" class="result-size">{{ formatSize(item.size) }}</span>
            </div>
          </template>

          <div v-if="searchStore.history.length && !searchStore.keyword" class="history">
            <div class="group-head">
              <span>── 最近搜索</span>
              <button class="history-clear" title="清空搜索记录" @click="clearHistoryItems()">
                清空
              </button>
            </div>
            <div v-for="h in searchStore.history" :key="h" class="history-item">
              <span class="history-text" @click="searchStore.keyword = h; searchStore.run()">
                {{ h }}
              </span>
              <button
                class="history-del"
                title="删除该记录"
                @click.stop="removeHistoryItem(h)"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.search-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  /* 毛玻璃：半透明 + 模糊透出下层页面/壁纸 */
  background: color-mix(
    in srgb,
    var(--md-sys-color-surface-container-low) 82%,
    transparent
  );
  -webkit-backdrop-filter: blur(24px) saturate(160%);
  backdrop-filter: blur(24px) saturate(160%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.search-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
}

.search-input-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 16px;
  border-radius: 24px;
  border: 1px solid color-mix(in srgb, var(--md-sys-color-outline) 55%, transparent);
  background: color-mix(
    in srgb,
    var(--md-sys-color-surface-container) 58%,
    transparent
  );
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  color: var(--md-sys-color-on-surface-variant);
}

.search-input-wrap:focus-within {
  border-color: var(--md-sys-color-primary);
  box-shadow: 0 0 0 2px var(--md-sys-color-primary-container);
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: var(--md-sys-color-on-surface);
  font-size: 16px;
  font-family: inherit;
}

.search-input::placeholder {
  color: var(--md-sys-color-on-surface-variant);
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  cursor: pointer;
}

.clear-btn:hover {
  background: var(--md-sys-color-surface-container-high);
}

.search-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 24px 32px;
  max-width: 720px;
  width: 100%;
  margin: 0 auto;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 0 16px;
}

.filter-chip {
  height: 32px;
  padding: 0 16px;
  border-radius: 16px;
  border: 1px solid var(--md-sys-color-outline);
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 13px;
  cursor: pointer;
  transition: all 150ms var(--md-ease-standard);
}

.filter-chip.on {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  border-color: transparent;
  font-weight: 600;
}

.search-state {
  padding: 48px 0 24px;
  text-align: center;
  color: var(--md-sys-color-on-surface-variant);
}

.index-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 4px 4px;
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  background: color-mix(
    in srgb,
    var(--md-sys-color-surface-container-high) 62%,
    transparent
  );
}

.index-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--md-sys-color-primary);
  animation: index-pulse 1.4s ease-in-out infinite;
}

@keyframes index-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}

.scan-hint {
  font-size: 13px;
  color: var(--md-sys-color-primary);
  margin-bottom: 24px;
}

.empty-title {
  font-size: 15px;
  font-weight: 500;
  color: var(--md-sys-color-on-surface);
  margin-bottom: 6px;
}

.empty-sub {
  font-size: 13px;
  color: var(--md-sys-color-on-surface-variant);
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  padding: 14px 4px 8px;
}

.engine-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 8px;
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 16px;
  cursor: pointer;
  transition: background-color 150ms var(--md-ease-standard);
}

.result-item:hover {
  background: color-mix(
    in srgb,
    var(--md-sys-color-surface-container-high) 62%,
    transparent
  );
}

.result-icon {
  font-size: 20px;
}

.result-main {
  flex: 1;
  min-width: 0;
}

.result-name {
  font-size: 14px;
  font-weight: 500;
}

.result-name :deep(mark) {
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  border-radius: 4px;
  padding: 0 2px;
}

.result-path {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  margin-top: 2px;
}

.match-badge {
  font-size: 11px;
  color: var(--md-sys-color-primary);
  background: var(--md-sys-color-primary-container);
  padding: 3px 10px;
  border-radius: 10px;
  white-space: nowrap;
}

.result-size {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  white-space: nowrap;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px 2px 12px;
  border-radius: 16px;
  font-size: 14px;
}

.history-item:hover {
  background: color-mix(
    in srgb,
    var(--md-sys-color-surface-container-high) 62%,
    transparent
  );
}

.history-text {
  flex: 1;
  padding: 8px 0;
  cursor: pointer;
  color: var(--md-sys-color-on-surface-variant);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-item:hover .history-text {
  color: var(--md-sys-color-on-surface);
}

.history-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  cursor: pointer;
  opacity: 0.45;
  transition: opacity 150ms var(--md-ease-standard),
    background-color 150ms var(--md-ease-standard);
}

.history-item:hover .history-del,
.history-del:focus-visible {
  opacity: 1;
}

.history-del:hover {
  background: var(--md-sys-color-error-container);
  color: var(--md-sys-color-on-error-container);
}

.history-clear {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 12px;
  color: var(--md-sys-color-primary);
  padding: 2px 6px;
  border-radius: 6px;
}

.history-clear:hover {
  background: var(--md-sys-color-surface-container-high);
}

/* 搜索浮层动画：从顶部向下覆盖（spring） */
.search-overlay-enter-active {
  animation: md-slide-down 350ms var(--md-ease-emphasized);
}
.search-overlay-leave-active {
  animation: md-slide-down 300ms var(--md-ease-standard) reverse;
}
</style>
