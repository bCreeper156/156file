<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue'
import type { FileItem } from '@/types'
import { useFileStore } from '@/stores/useFileStore'
import { useFileActions } from '@/composables/useFileActions'
import { formatSize, formatTime, fileIcon, typeLabel } from '@/utils/format'
import { NDropdown, NCheckbox } from 'naive-ui'
import type { DropdownOption } from 'naive-ui'

defineProps<{ items: FileItem[] }>()

const fileStore = useFileStore()
const { openItem, contextMenuOptions, batchMenuOptions, handleMenuSelect, handleBatchSelect } =
  useFileActions()

const allSelected = computed(() =>
  fileStore.files.length > 0 && fileStore.selected.size === fileStore.files.length,
)

const allIndeterminate = computed(() =>
  fileStore.selected.size > 0 && fileStore.selected.size < fileStore.files.length,
)

/** 是否处于"剪切待粘贴"状态（点击剪切后源条目半透明置灰） */
function isClipCut(item: FileItem): boolean {
  const c = fileStore.clipboard
  return !!c && c.action === 'cut' && c.items.some((i) => i.path === item.path)
}

function onAllToggle() {
  allSelected.value ? fileStore.clearSelect() : fileStore.selectAll()
}

/* ---------- 条目右键菜单：manual 手动定位 ----------
 * naive-ui 的 Dropdown 运行时 triggerEventMap 不含 contextmenu，
 * 因此不再依赖 :trigger="'contextmenu'"，改为右键时记录坐标/条目并手动展示菜单。 */
const rowMenu = reactive<{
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

const rowOptions = computed<DropdownOption[]>(() => {
  if (rowMenu.batch) return batchMenuOptions(fileStore.selected.size)
  return rowMenu.item ? contextMenuOptions(rowMenu.item) : []
})

function onRowCtx(item: FileItem, e: MouseEvent) {
  e.preventDefault()
  rowMenu.item = item
  // 右键的条目已在多选集合中：进入批量操作模式
  rowMenu.batch = fileStore.selected.has(item.id) && fileStore.selected.size > 1
  rowMenu.x = Math.min(e.clientX, window.innerWidth - 200)
  rowMenu.y = Math.min(e.clientY, window.innerHeight - 340)
  rowMenu.show = true
}

function closeRowMenu() {
  rowMenu.show = false
}

function onRowSelect(key: string) {
  const it = rowMenu.item
  const batch = rowMenu.batch
  closeRowMenu()
  if (batch) handleBatchSelect(key, fileStore.selectedItems)
  else if (it) handleMenuSelect(key, it)
}

/** 在本菜单外任意右键时收起自身，避免与空白区菜单等叠加 */
function onMenuOutside(e: Event) {
  if (!rowMenu.show) return
  const t = e.target as HTMLElement | null
  if (t && t.closest('.n-dropdown-menu')) return
  rowMenu.show = false
}

onMounted(() => window.addEventListener('contextmenu', onMenuOutside, true))
onUnmounted(() => window.removeEventListener('contextmenu', onMenuOutside, true))
</script>

<template>
  <div class="file-table-wrap">
    <table class="file-table">
      <thead>
        <tr>
          <th class="col-check">
            <NCheckbox
              :checked="allSelected"
              :indeterminate="allIndeterminate"
              @update:checked="onAllToggle"
            />
          </th>
          <th class="col-name" @click="fileStore.setSort('name')">
            名称 <span v-if="fileStore.sortKey === 'name'">{{ fileStore.sortOrder === 'asc' ? '↑' : '↓' }}</span>
          </th>
          <th class="col-size" @click="fileStore.setSort('size')">
            大小 <span v-if="fileStore.sortKey === 'size'">{{ fileStore.sortOrder === 'asc' ? '↑' : '↓' }}</span>
          </th>
          <th class="col-type">类型</th>
          <th class="col-mtime" @click="fileStore.setSort('mtime')">
            修改时间 <span v-if="fileStore.sortKey === 'mtime'">{{ fileStore.sortOrder === 'asc' ? '↑' : '↓' }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="item in items"
          :key="item.id"
          class="file-row"
          :class="{ selected: fileStore.selected.has(item.id), 'clip-cut': isClipCut(item) }"
          @contextmenu="onRowCtx(item, $event)"
          @dblclick="openItem(item)"
          @click="fileStore.toggleSelect(item.id)"
        >
            <td class="col-check" @click.stop>
              <NCheckbox :checked="fileStore.selected.has(item.id)" />
            </td>
            <td class="col-name">
              <span class="file-icon">{{ fileIcon(item.ext, item.type) }}</span>
              <span class="file-name ellipsis" :title="item.name">{{ item.name }}</span>
            </td>
            <td class="col-size">{{ formatSize(item.size) }}</td>
            <td class="col-type">
              <span class="type-chip">{{ typeLabel(item.ext, item.type) }}</span>
            </td>
            <td class="col-mtime">{{ formatTime(item.mtime) }}</td>
          </tr>
        <tr v-if="items.length === 0" class="empty-row">
          <td colspan="5">
            <div class="md-empty">
              <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              <div>
                <div style="font-size:15px;font-weight:600">此文件夹为空</div>
                <div style="font-size:13px;margin-top:4px">拖拽文件到此处即可上传（后端接入后生效）</div>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 条目右键菜单：manual 手动定位（naive-ui 不支持 contextmenu trigger） -->
    <NDropdown
      :show="rowMenu.show"
      :x="rowMenu.x"
      :y="rowMenu.y"
      :options="rowOptions"
      :placement="'bottom-start'"
      :trigger="'manual'"
      @select="onRowSelect"
      @clickoutside="closeRowMenu"
    />
  </div>
</template>

<style scoped>
.file-table-wrap {
  padding-bottom: 24px;
}

.file-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.file-table thead th {
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  color: var(--md-sys-color-on-surface-variant);
  padding: 10px 12px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.file-row {
  cursor: pointer;
  transition: background-color 200ms var(--md-ease-out); /* 选中背景扩展 */
  user-select: none;
}

.file-row:hover {
  background: var(--md-sys-color-surface-container-low);
}

.file-row.selected {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.file-row.clip-cut {
  opacity: 0.45;
}

.file-row td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  white-space: nowrap;
}

.col-check {
  width: 44px;
}

.col-name {
  width: auto;
}

.col-size,
.col-type,
.col-mtime {
  width: 140px;
  color: var(--md-sys-color-on-surface-variant);
}

.file-icon {
  margin-right: 10px;
  font-size: 16px;
}

.file-name {
  display: inline-block;
  max-width: 100%;
  vertical-align: middle;
}

.type-chip {
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 10px;
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface-variant);
}

.empty-row td {
  border-bottom: none;
}
</style>
