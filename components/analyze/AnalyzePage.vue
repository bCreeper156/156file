  <script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { AnalyzeNode } from '@/types'
import { useFileStore } from '@/stores/useFileStore'
import { analyzeScan } from '@/api/files'
import type { AnalyzeResult, AnalyzeFile } from '@/api/files'
import { fileUrl, triggerDownload } from '@/api/client'
import { defaultViewer } from '@/viewers/registry'
import { formatSize } from '@/utils/format'
import { NButton, NProgress } from 'naive-ui'
import M3Select from '@/components/common/M3Select.vue'

const router = useRouter()
const fileStore = useFileStore()

const driveOptions = computed(() =>
  fileStore.disks.map((d) => ({ label: d.name, value: '/' + d.name })),
)

const target = ref('/C盘')
const currentPath = ref('/C盘')
const scanning = ref(false)
const scannedFiles = ref(0)
const aborted = ref(false)
const result = ref<AnalyzeNode | null>(null)
const bigFiles = ref<AnalyzeFile[]>([])

/** 结果缓存：切换文件夹不用重扫 */
const cache = new Map<string, AnalyzeResult>()

function applyResult(r: AnalyzeResult) {
  result.value = r.node
  bigFiles.value = r.files
  scannedFiles.value = r.scanned
  aborted.value = r.aborted
  currentPath.value = r.node.path
}

/** 扫描指定目录（真实遍历文件系统） */
async function scanPath(p: string) {
  if (scanning.value) return
  const cached = cache.get(p)
  if (cached) {
    applyResult(cached)
    return
  }
  scanning.value = true
  result.value = null
  scannedFiles.value = 0
  try {
    const r = await analyzeScan(p)
    cache.set(p, r)
    applyResult(r)
  } finally {
    scanning.value = false
  }
}

function startScan() {
  if (target.value) void scanPath(target.value)
}

/** 点击大文件：可预览类型进入预览，仅下载类型直接下载 */
function openBigFile(f: AnalyzeFile) {
  const ext = f.path.split('.').pop()?.toLowerCase() ?? ''
  if (defaultViewer(ext) === 'download') {
    triggerDownload(fileUrl(f.path, 'download'), f.name)
    return
  }
  router.push('/preview/' + encodeURIComponent(f.path))
}

/** 点击图例 / 列表行下钻：重新扫描该目录 */
function drill(node: AnalyzeNode) {
  void scanPath(node.path)
}

/** 点击环形图中央返回当前根 */
function backToRoot() {
  void scanPath(currentPath.value)
}

/** 环形图（conic-gradient，可下钻） */
const ringStyle = computed(() => {
  if (!result.value) return {}
  const children = (result.value.children ?? []).sort((a, b) => b.size - a.size)
  const total = result.value.size || 1
  let acc = 0
  const segs = children.map((c, i) => {
    const from = acc
    acc += (c.size / total) * 360
    return { ...c, from, to: acc, color: PALETTE[i % PALETTE.length] }
  })
  const gradient = segs
    .map((s) => `${s.color} ${s.from}deg ${s.to}deg`)
    .join(', ')
  return {
    background: `conic-gradient(${gradient || 'var(--md-sys-color-surface-container-high)'})`,
  }
})

const PALETTE = ['#6750A4', '#7C4DFF', '#B388FF', '#4DD0E1', '#F2B84B', '#F26D6D', '#34C98A', '#E0708F']

const flatList = computed(() => (result.value?.children ?? []).map((c) => ({ ...c, depth: 1 })))

const maxSize = computed(() => (flatList.value.length ? flatList.value[0].size : 1))
const maxBig = computed(() => (bigFiles.value.length ? bigFiles.value[0].size : 1))

/** 当前扫描目录是否属于 C 盘（C盘大文件多为系统文件，需额外警示） */
const isCDrive = computed(() => {
  const p = result.value?.path ?? currentPath.value
  return p === '/C盘' || p.startsWith('/C盘/')
})

function goSettings() {
  router.push('/settings')
}
</script>

<template>
  <div class="analyze-page">
    <header class="analyze-head">
      <button class="md-icon-btn" title="返回" @click="router.back()">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </button>
      <h1>大文件分析</h1>
    </header>

    <div class="analyze-body">
      <div class="scan-bar md-card">
        <M3Select
          :model-value="target"
          :options="driveOptions"
          width="140px"
          aria-label="选择磁盘"
          @update:model-value="(v) => (target = String(v))"
        />
        <NButton type="primary" :loading="scanning" @click="startScan">
          {{ scanning ? '扫描中…' : '开始扫描' }}
        </NButton>
        <div v-if="scanning" class="scan-progress">
          <NProgress
            type="line"
            :percentage="0"
            indeterminate
            :height="8"
            :show-indicator="false"
            style="width: 200px"
          />
          <span class="scan-info">正在扫描真实文件系统…已遍历 {{ scannedFiles.toLocaleString() }} 个文件</span>
        </div>
        <div v-else-if="aborted" class="scan-warn">
          已达扫描上限（50 万文件），结果可能不完整，建议对单个目录扫描
        </div>
      </div>

      <div v-if="result && isCDrive" class="c-drive-warn md-card">
        <span class="warn-icon">⚠️</span>
        <span>C盘大文件可能为系统文件，请谨慎操作，为了您的数据安全，本软件不提供一键删除功能</span>
      </div>

      <div v-if="result" class="result-wrap">
        <div class="ring-card md-card" @click="backToRoot">
          <div class="ring" :style="ringStyle">
            <div class="ring-hole">
              <div class="ring-total">{{ formatSize(result.size) }}</div>
              <div class="ring-label">{{ result.name }} 空间占用</div>
            </div>
          </div>
          <div class="ring-legend">
            <div
              v-for="(child, i) in (result.children ?? []).sort((a, b) => b.size - a.size)"
              :key="child.path"
              class="legend-row"
              @click="drill(child)"
            >
              <span class="legend-dot" :style="{ background: PALETTE[i % PALETTE.length] }" />
              <span class="legend-name ellipsis">{{ child.name }}</span>
              <span class="legend-size">{{ formatSize(child.size) }}</span>
              <span class="legend-percent">{{ Math.round((child.size / result.size) * 100) }}%</span>
            </div>
          </div>
          <div class="ring-hint">点击图例或中央下钻 · 点击中央返回</div>
        </div>

        <div class="list-card md-card">
          <div class="list-head">
            <span>目录占用 · 按大小降序</span>
            <span class="list-count">{{ flatList.length }} 项</span>
          </div>
          <div
            v-for="node in flatList"
            :key="node.path"
            class="list-row"
            :style="{ paddingLeft: node.depth * 20 + 12 + 'px' }"
            @click="drill(node)"
          >
            <span class="row-icon">📁</span>
            <span class="row-name ellipsis">{{ node.name }}</span>
            <div class="row-bar-wrap">
              <div class="row-bar" :style="{ width: (node.size / maxSize) * 100 + '%' }" />
            </div>
            <span class="row-size">{{ formatSize(node.size) }}</span>
            <span class="row-percent">{{ Math.round((node.size / result.size) * 100) }}%</span>
          </div>
          <div v-if="flatList.length === 0" class="md-empty">该目录下没有子目录</div>

          <template v-if="bigFiles.length">
            <div class="list-head" style="margin-top: 12px">
              <span>大文件 TOP（≥ 10MB）</span>
              <span class="list-count">{{ bigFiles.length }} 个</span>
            </div>
            <div
              v-for="f in bigFiles.slice(0, 20)"
              :key="f.path"
              class="list-row"
              @click="openBigFile(f)"
            >
              <span class="row-icon">📄</span>
              <span class="row-name ellipsis">{{ f.name }}</span>
              <div class="row-bar-wrap">
                <div class="row-bar" :style="{ width: (f.size / maxBig) * 100 + '%' }" />
              </div>
              <span class="row-size">{{ formatSize(f.size) }}</span>
              <span class="row-percent"></span>
            </div>
          </template>
        </div>
      </div>

      <div v-else class="idle md-card">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
        <div>选择磁盘后点击"开始扫描"，分析空间占用情况</div>
        <div class="idle-sub">扫描结果会缓存，切换文件夹无需重扫</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.analyze-page {
  min-height: 100vh;
  background: var(--md-sys-color-background);
}

.analyze-head {
  height: var(--md-topbar-height);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface);
  position: sticky;
  top: 0;
  z-index: 10;
}

.analyze-head h1 {
  font-size: 17px;
  font-weight: 700;
  margin: 0;
}

.analyze-body {
  max-width: 980px;
  margin: 0 auto;
  padding: 20px 16px 40px;
}

.scan-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  flex-wrap: wrap;
}

.scan-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 240px;
}

.scan-info {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  white-space: nowrap;
}

.scan-warn {
  font-size: 12px;
  color: var(--md-sys-color-error, #b3261e);
  background: color-mix(in srgb, var(--md-sys-color-error-container, #ffdad6) 40%, transparent);
  padding: 6px 14px;
  border-radius: 14px;
}

.c-drive-warn {
  margin-top: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  font-size: 13px;
  font-weight: 500;
  color: var(--md-sys-color-on-error-container, #410e0b);
  background: var(--md-sys-color-error-container, #ffdad6);
  border-radius: 14px;
  line-height: 1.5;
}

.warn-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.result-wrap {
  margin-top: 20px;
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 16px;
}

.ring-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  cursor: pointer;
}

.ring {
  width: 220px;
  height: 220px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.ring-hole {
  width: 132px;
  height: 132px;
  border-radius: 50%;
  background: var(--md-sys-color-surface-container-low);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.ring-total {
  font-size: 20px;
  font-weight: 800;
  color: var(--md-sys-color-on-surface);
}

.ring-label {
  font-size: 11px;
  color: var(--md-sys-color-on-surface-variant);
}

.ring-legend {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.legend-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  padding: 6px 8px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 150ms var(--md-ease-standard);
}

.legend-row:hover {
  background: var(--md-sys-color-surface-container-high);
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-name {
  flex: 1;
}

.legend-size {
  color: var(--md-sys-color-on-surface-variant);
  font-size: 12px;
}

.legend-percent {
  width: 40px;
  text-align: right;
  font-weight: 600;
  color: var(--md-sys-color-primary);
}

.ring-hint {
  font-size: 11px;
  color: var(--md-sys-color-outline);
}

.list-card {
  padding: 12px 8px;
  overflow: hidden;
}

.list-head {
  display: flex;
  justify-content: space-between;
  padding: 8px 16px 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--md-sys-color-on-surface-variant);
}

.list-count {
  color: var(--md-sys-color-outline);
  font-weight: 400;
}

.list-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  font-size: 13px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 150ms var(--md-ease-standard);
}

.list-row:hover {
  background: var(--md-sys-color-surface-container-high);
}

.row-icon {
  font-size: 15px;
  flex-shrink: 0;
}

.row-name {
  flex: 0 0 200px;
}

.row-bar-wrap {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: var(--md-sys-color-surface-container-highest);
  overflow: hidden;
}

.row-bar {
  height: 100%;
  border-radius: 3px;
  background: var(--md-sys-color-primary);
  opacity: 0.75;
}

.row-size {
  width: 80px;
  text-align: right;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 12px;
}

.row-percent {
  width: 44px;
  text-align: right;
  font-weight: 600;
  color: var(--md-sys-color-primary);
  font-size: 12px;
}

.idle {
  margin-top: 20px;
  padding: 64px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 14px;
  text-align: center;
}

.idle-sub {
  font-size: 12px;
  color: var(--md-sys-color-outline);
}

@media (max-width: 860px) {
  .result-wrap {
    grid-template-columns: 1fr;
  }
}
</style>
