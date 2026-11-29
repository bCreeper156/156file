<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue'
import type { FileItem } from '@/types'
import { useFileStore } from '@/stores/useFileStore'
import { useFileActions } from '@/composables/useFileActions'
import { formatSize, formatTime, fileCategory } from '@/utils/format'
import { NDropdown } from 'naive-ui'
import type { DropdownOption } from 'naive-ui'

defineProps<{ items: FileItem[] }>()

const fileStore = useFileStore()
const { openItem, contextMenuOptions, batchMenuOptions, handleMenuSelect, handleBatchSelect } =
  useFileActions()

function cardStyle(item: FileItem) {
  const cat = fileCategory(item.ext, item.type)
  const palette: Record<string, [string, string]> = {
    image: ['#B388FF', '#7C4DFF'],
    video: ['#4DD0E1', '#0097A7'],
    audio: ['#F2B84B', '#D98A1F'],
    doc: ['#82B1FF', '#448AFF'],
    code: ['#69F0AE', '#00BFA5'],
    folder: ['#B388FF', '#7C4DFF'],
    other: ['#B0BEC5', '#78909C'],
  }
  const [from, to] = palette[cat] ?? palette.other
  return { background: `linear-gradient(135deg, ${from}22, ${to}33)` }
}

function cardLetter(item: FileItem) {
  if (item.type === 'folder') return '📁'
  return item.ext ? item.ext.toUpperCase().slice(0, 3) : '📄'
}

/** 是否处于"剪切待粘贴"状态（点击剪切后源卡片半透明置灰） */
function isClipCut(item: FileItem): boolean {
  const c = fileStore.clipboard
  return !!c && c.action === 'cut' && c.items.some((i) => i.path === item.path)
}

/* ---------- 条目右键菜单：manual 手动定位 ----------
 * naive-ui 的 Dropdown 运行时 triggerEventMap 不含 contextmenu，
 * 因此不再依赖 :trigger="'contextmenu'"，改为右键时记录坐标/条目并手动展示菜单。 */
const cardMenu = reactive<{
  show: boolean
  x: number
  y: number
  item: FileItem | null
  batch: boolean
}>({
  show: false,
  x: 0,
  y: 0,
  item: null,
  batch: false,
})

const cardOptions = computed<DropdownOption[]>(() => {
  if (cardMenu.batch) return batchMenuOptions(fileStore.selected.size)
  return cardMenu.item ? contextMenuOptions(cardMenu.item) : []
})

function onCardCtx(item: FileItem, e: MouseEvent) {
  e.preventDefault()
  cardMenu.item = item
  // 右键的条目已在多选集合中：进入批量操作模式
  cardMenu.batch = fileStore.selected.has(item.id) && fileStore.selected.size > 1
  cardMenu.x = Math.min(e.clientX, window.innerWidth - 200)
  cardMenu.y = Math.min(e.clientY, window.innerHeight - 340)
  cardMenu.show = true
}

function closeCardMenu() {
  cardMenu.show = false
}

function onCardSelect(key: string) {
  const it = cardMenu.item
  const batch = cardMenu.batch
  closeCardMenu()
  if (batch) handleBatchSelect(key, fileStore.selectedItems)
  else if (it) handleMenuSelect(key, it)
}

/** 在本菜单外任意右键时收起自身，避免与空白区菜单等叠加 */
function onMenuOutside(e: Event) {
  if (!cardMenu.show) return
  const t = e.target as HTMLElement | null
  if (t && t.closest('.n-dropdown-menu')) return
  cardMenu.show = false
}

onMounted(() => window.addEventListener('contextmenu', onMenuOutside, true))
onUnmounted(() => window.removeEventListener('contextmenu', onMenuOutside, true))
</script>

<template>
  <div class="grid-wrap">
    <div class="grid">
      <div
        v-for="item in items"
        :key="item.id"
        class="grid-card"
        :class="{ selected: fileStore.selected.has(item.id), 'clip-cut': isClipCut(item) }"
        @contextmenu="onCardCtx(item, $event)"
        @dblclick="openItem(item)"
        @click="fileStore.toggleSelect(item.id)"
      >
          <div class="thumb" :style="cardStyle(item)">
            <img v-if="item.type === 'file' && item.thumb" :src="item.thumb" :alt="item.name" loading="lazy" />
            <span v-else class="thumb-letter">{{ cardLetter(item) }}</span>
            <span v-if="item.type === 'file'" class="thumb-ext">{{ item.ext || 'FILE' }}</span>
          </div>
          <div class="card-meta">
            <div class="card-name ellipsis" :title="item.name">{{ item.name }}</div>
            <div class="card-sub">
              {{ item.type === 'folder' ? '文件夹' : formatSize(item.size) }} · {{ formatTime(item.mtime) }}
            </div>
          </div>
      </div>
    </div>

    <!-- 条目右键菜单：manual 手动定位 -->
    <NDropdown
      :show="cardMenu.show"
      :x="cardMenu.x"
      :y="cardMenu.y"
      :options="cardOptions"
      :placement="'bottom-start'"
      :trigger="'manual'"
      @select="onCardSelect"
      @clickoutside="closeCardMenu"
    />

    <div v-if="items.length === 0" class="md-empty">
      <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
      <div>
        <div style="font-size:15px;font-weight:600">此文件夹为空</div>
        <div style="font-size:13px;margin-top:4px">拖拽文件到此处即可上传（后端接入后生效）</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.grid-wrap {
  padding-bottom: 24px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

.grid-card {
  border-radius: var(--md-shape-card);
  border: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  overflow: hidden;
  cursor: pointer;
  transition: transform 200ms var(--md-ease-standard),
    box-shadow 200ms var(--md-ease-standard),
    background-color 200ms var(--md-ease-standard),
    border-color 200ms var(--md-ease-standard);
}

.grid-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
}

.grid-card.selected {
  border-color: var(--md-sys-color-primary);
  background: var(--md-sys-color-secondary-container);
  box-shadow: 0 0 0 2px var(--md-sys-color-primary);
}

.grid-card.clip-cut {
  opacity: 0.45;
  filter: grayscale(0.6);
}

.thumb {
  position: relative;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-letter {
  font-size: 40px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}

.thumb-ext {
  position: absolute;
  right: 8px;
  bottom: 8px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(0, 0, 0, 0.35);
  padding: 2px 8px;
  border-radius: 8px;
  backdrop-filter: blur(4px);
}

.card-meta {
  padding: 10px 12px 12px;
}

.card-name {
  font-size: 13px;
  font-weight: 600;
}

.card-sub {
  margin-top: 4px;
  font-size: 11px;
  color: var(--md-sys-color-on-surface-variant);
}

@media (max-width: 767px) {
  .grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
  }
}
</style>
