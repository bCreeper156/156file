<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFileStore } from '@/stores/useFileStore'
import { useFileActions } from '@/composables/useFileActions'
import { pathExists } from '@/api/files'
import { formatSize, parentPath } from '@/utils/format'
import Sidebar from './Sidebar.vue'
import TopBar from './TopBar.vue'
import FileListDetailed from '@/components/file/FileListDetailed.vue'
import FileGridThumb from '@/components/file/FileGridThumb.vue'
import PartitionHome from '@/components/file/PartitionHome.vue'
import FileDialogsHost from '@/components/file/FileDialogsHost.vue'
import SearchOverlay from '@/components/search/SearchOverlay.vue'
import MiniPlayer from './MiniPlayer.vue'
import { NButton, NTooltip, NDropdown } from 'naive-ui'
import M3Select from '@/components/common/M3Select.vue'
import type { DropdownOption } from 'naive-ui'
import type { SortKey } from '@/types'

const route = useRoute()
const router = useRouter()
const fileStore = useFileStore()

const loading = computed(() => fileStore.loading)
const files = computed(() => fileStore.sortedFiles)
const selectedCount = computed(() => fileStore.selected.size)
const totalCount = computed(() => fileStore.files.length)
/** 根路径“此电脑”：以分区平铺首页展示 */
const isRoot = computed(() => fileStore.currentPath === '/')

const activeDisk = computed(
  () =>
    fileStore.disks.find((d) => fileStore.currentPath.startsWith(`/${d.name}`)) ??
    fileStore.disks[0],
)
const diskPercent = computed(() =>
  activeDisk.value ? Math.round((activeDisk.value.used / activeDisk.value.total) * 100) : 0,
)

const sortOptions = [
  { label: '名称', value: 'name' },
  { label: '大小', value: 'size' },
  { label: '修改时间', value: 'mtime' },
  { label: '类型', value: 'type' },
]

async function syncPath() {
  const p = (route.query.path as string) || '/'
  // 根路径“此电脑”始终视为合法，避免受后端 /exists 判断影响而停在原目录
  if (p !== '/' && !(await pathExists(p))) {
    router.replace({ path: '/', query: { path: '/' } })
    return
  }
  await fileStore.load(p)
}

onMounted(() => {
  fileStore.startDiskMonitor()
  void syncPath()
  startPolling()
})
watch(() => route.query.path, syncPath)

/* ---------- 变更检测：后台轮询当前目录，外部改动即时自动刷新 ---------- */
const POLL_MS = 3000
let pollTimer: number | undefined
function startPolling() {
  stopPolling()
  pollTimer = window.setInterval(() => {
    void fileStore.refresh()
  }, POLL_MS)
}
function stopPolling() {
  if (pollTimer) {
    window.clearInterval(pollTimer)
    pollTimer = undefined
  }
}

/** 手动点“刷新”：立即做一次变更检测（有改动才更新，无改动不打扰） */
function refreshNow() {
  void fileStore.refresh()
}

/** 键盘快捷键（策划文档十三） */
function onKeydown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  // Ctrl/Cmd + K 打开搜索由 main.ts 的 window 级监听统一处理（禁用浏览器原生行为）
  if (e.ctrlKey || e.metaKey) return
  if (e.key === 'Backspace') {
    e.preventDefault()
    if (fileStore.currentPath !== '/') {
      router.push({ path: '/', query: { path: parentPath(fileStore.currentPath) } })
    }
  }
}

/* ---------- 空白区域右键菜单：新建 / 粘贴 / 属性（当前文件夹） ---------- */
const actions = useFileActions()
const blank = reactive({ show: false, x: 0, y: 0 })

const blankOptions = computed<DropdownOption[]>(() => [
  {
    label: '新建',
    key: 'new',
    children: [
      { label: '文件夹', key: 'new-folder' },
      { label: '文本文件', key: 'new-file' },
    ],
  },
  { label: '粘贴', key: 'paste', disabled: !fileStore.clipboard },
  { type: 'divider', key: 'bd1' },
  { label: '属性', key: 'props' },
])

function closeBlank() {
  blank.show = false
}

/** 在文件区域空白处右键：弹出目录级菜单；条目上右键由其自身的条目菜单处理 */
function onAreaContext(e: MouseEvent) {
  const t = e.target as HTMLElement | null
  if (t && t.closest('.file-row, .grid-card')) return
  // 靠近视口右/下边缘时上收坐标，避免菜单溢出
  blank.x = Math.min(e.clientX, window.innerWidth - 180)
  blank.y = Math.min(e.clientY, window.innerHeight - 220)
  blank.show = true
}

function onBlankSelect(key: string) {
  closeBlank()
  switch (key) {
    case 'new-folder':
      actions.create('folder')
      break
    case 'new-file':
      actions.create('file')
      break
    case 'paste':
      void actions.paste(fileStore.currentPath)
      break
    case 'props':
      actions.showFolderProperties()
      break
  }
}

/** 菜单打开期间：在菜单外任意右键 / 滚动画布时关闭，避免菜单残留 */
function onGlobalClose(e: Event) {
  if (!blank.show) return
  const t = e.target as HTMLElement | null
  if (t && t.closest('.n-dropdown-menu')) return
  closeBlank()
}

onMounted(() => {
  window.addEventListener('contextmenu', onGlobalClose, true)
  window.addEventListener('wheel', onGlobalClose, true)
})
onUnmounted(() => {
  window.removeEventListener('contextmenu', onGlobalClose, true)
  window.removeEventListener('wheel', onGlobalClose, true)
  stopPolling()
  fileStore.stopDiskMonitor()
})

/** 切换目录 / 清空选择时收起空白区菜单 */
watch(() => fileStore.currentPath, closeBlank)
</script>

<template>
  <div class="app-layout" @keydown="onKeydown">
    <Sidebar />
    <div class="app-main">
      <TopBar />
      <main class="app-content">
        <div class="toolbar">
          <div class="toolbar-left">
            <M3Select
              :model-value="fileStore.sortKey"
              :options="sortOptions"
              size="small"
              width="110px"
              aria-label="排序方式"
              @update:model-value="(v) => fileStore.setSort(v as SortKey)"
            />
            <span class="sort-indicator">{{ fileStore.sortOrder === 'asc' ? '↑' : '↓' }}</span>
            <NTooltip>
              <template #trigger>
                <button class="md-icon-btn" title="刷新（检测并更新改动）" @click="refreshNow">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                    <path d="M21 3v6h-6" />
                  </svg>
                </button>
              </template>
              刷新
            </NTooltip>
            <span v-if="selectedCount" class="selection-state">已选 {{ selectedCount }} 项</span>
          </div>
          <div class="toolbar-right">
            <NButton text :disabled="!selectedCount" @click="fileStore.clearSelect()">
              取消选择
            </NButton>
            <div class="view-switch" role="tablist" aria-label="视图切换">
              <button
                class="md-icon-btn"
                :class="{ 'is-active': fileStore.viewMode === 'list' }"
                title="详细信息"
                @click="fileStore.viewMode = 'list'"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <rect x="3" y="4" width="18" height="4" rx="1" />
                  <rect x="3" y="10" width="18" height="4" rx="1" />
                  <rect x="3" y="16" width="18" height="4" rx="1" />
                </svg>
              </button>
              <button
                class="md-icon-btn"
                :class="{ 'is-active': fileStore.viewMode === 'grid' }"
                title="缩略图"
                @click="fileStore.viewMode = 'grid'"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <rect x="3" y="3" width="7" height="7" rx="2" />
                  <rect x="14" y="3" width="7" height="7" rx="2" />
                  <rect x="3" y="14" width="7" height="7" rx="2" />
                  <rect x="14" y="14" width="7" height="7" rx="2" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div class="content-area" @contextmenu="onAreaContext">
          <div v-if="loading" class="skeleton-wrap">
            <div
              class="md-skeleton"
              v-for="i in 7"
              :key="i"
              :style="{ height: '52px', marginBottom: '8px' }"
            />
          </div>
          <transition v-else-if="isRoot" name="fade" mode="out-in">
            <PartitionHome />
          </transition>
          <transition v-else name="fade" mode="out-in">
            <FileListDetailed v-if="fileStore.viewMode === 'list'" :items="files" />
            <FileGridThumb v-else :items="files" />
          </transition>
        </div>

        <!-- 空白区右键菜单：手动定位、独立渲染（不能包裹文件列表，否则其触发插槽不渲染） -->
        <NDropdown
          :show="blank.show"
          :x="blank.x"
          :y="blank.y"
          :options="blankOptions"
          :placement="'bottom-start'"
          :trigger="'manual'"
          @select="onBlankSelect"
          @clickoutside="closeBlank"
        />
      </main>

      <footer class="app-bottom">
        <span v-if="isRoot">{{ fileStore.disks.length }} 个分区</span>
        <template v-else>
          <span>{{ totalCount }} 项</span>
          <span v-if="selectedCount">| 已选 {{ selectedCount }} 项</span>
        </template>
        <span class="bottom-spacer" />
        <span v-if="activeDisk && !isRoot">
          {{ activeDisk.name }} 已用 {{ formatSize(activeDisk.used) }} / 共 {{ formatSize(activeDisk.total) }}
          <span class="disk-bar"><i :style="{ width: diskPercent + '%' }" /></span>
        </span>
      </footer>
    </div>

    <SearchOverlay />
    <FileDialogsHost />
    <MiniPlayer />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--md-sys-color-background);
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.app-content {
  flex: 1;
  overflow: auto;
  padding: 4px 16px 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  position: sticky;
  top: 8px;
  z-index: 5;
  margin: 0 12px 12px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--md-sys-color-background) 88%, transparent);
  backdrop-filter: blur(10px);
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sort-indicator {
  font-size: 14px;
  color: var(--md-sys-color-on-surface-variant);
}

.selection-state {
  font-size: 13px;
  color: var(--md-sys-color-primary);
  font-weight: 600;
  background: var(--md-sys-color-primary-container);
  padding: 4px 12px;
  border-radius: 16px;
}

.view-switch {
  display: inline-flex;
  gap: 2px;
  background: var(--md-sys-color-surface-container-high);
  border-radius: var(--md-shape-button);
  padding: 2px;
}

.content-area {
  min-height: 200px;
  position: relative;
}

.skeleton-wrap {
  padding: 4px 0;
}

.app-bottom {
  height: var(--md-bottombar-height);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  border-top: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  white-space: nowrap;
  overflow: hidden;
}

.bottom-spacer {
  flex: 1;
}

.disk-bar {
  display: inline-block;
  width: 72px;
  height: 4px;
  border-radius: 2px;
  background: var(--md-sys-color-surface-container-highest);
  overflow: hidden;
  vertical-align: middle;
  margin-left: 6px;
}

.disk-bar i {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--md-sys-color-primary);
  transition: width 400ms var(--md-ease-standard);
}
</style>
