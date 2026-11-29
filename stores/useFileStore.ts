import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { FileItem, SortKey, SortOrder, ViewMode } from '@/types'
import { fetchFiles, fetchDisks } from '@/api/files'
import type { DiskInfo } from '@/api/files'
import { apiDirSig } from '@/api/ops'

export const useFileStore = defineStore('file', () => {
  const currentPath = ref('/')
  const files = ref<FileItem[]>([])
  const loading = ref(false)
  const selected = ref<Set<string>>(new Set())
  const viewMode = ref<ViewMode>('list')
  const sortKey = ref<SortKey>('name')
  const sortOrder = ref<SortOrder>('asc')
  const clipboard = ref<{ action: 'copy' | 'cut'; items: FileItem[] } | null>(null)
  const disks = ref<DiskInfo[]>([])

  /** 当前目录“内容指纹”：用于变更检测，外部改动后指纹会变 */
  const dirSig = ref<string | null>(null)

  /** 磁盘检测：记录上次轮询已存在的盘符名，用于识别“新插入”的分区 */
  const diskBaseline = new Set<string>()
  let diskPollStarted = false
  let diskTimer: number | undefined

  /**
   * 实时轮询磁盘列表：
   *  - 新分区写入 disks（侧边栏/根首页即时显示），并派发全局事件由 ToastHost 提示“检测到”；
   *  - 消失的分区从 disks 移除（侧边栏/根首页自动刷新），并派发全局事件提示“[名称]已被弹出”；
   *  - 首轮仅建立基线不提示，避免刚进入时把已有分区误报。
   */
  async function pollDisks() {
    let list: DiskInfo[]
    try {
      list = await fetchDisks()
    } catch {
      return
    }
    if (diskPollStarted) {
      const added = list.filter((d) => !diskBaseline.has(d.name))
      if (added.length) {
        window.dispatchEvent(
          new CustomEvent('156file:disks-changed', {
            detail: added.map((d) => d.name),
          }),
        )
      }
      const removed = [...diskBaseline].filter((n) => !list.some((d) => d.name === n))
      if (removed.length) {
        window.dispatchEvent(
          new CustomEvent('156file:disks-removed', {
            detail: removed,
          }),
        )
      }
    }
    diskBaseline.clear()
    list.forEach((d) => diskBaseline.add(d.name))
    disks.value = list
    diskPollStarted = true
  }

  /** 启动磁盘热插拔检测（后端不可达/Mock 态列表恒定，不会触发新增） */
  function startDiskMonitor() {
    stopDiskMonitor()
    void pollDisks()
    diskTimer = window.setInterval(() => void pollDisks(), 3000)
  }

  function stopDiskMonitor() {
    if (diskTimer) {
      window.clearInterval(diskTimer)
      diskTimer = undefined
    }
  }

  const selectedItems = computed(() =>
    files.value.filter((f) => selected.value.has(f.id)),
  )

  const sortedFiles = computed(() => {
    const list = [...files.value]
    const dir = sortOrder.value === 'asc' ? 1 : -1
    list.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1
      let r = 0
      switch (sortKey.value) {
        case 'name':
          r = a.name.localeCompare(b.name, 'zh-CN', { numeric: true })
          break
        case 'size':
          r = a.size - b.size
          break
        case 'mtime':
          r = new Date(a.mtime).getTime() - new Date(b.mtime).getTime()
          break
        case 'type':
          r = a.ext.localeCompare(b.ext)
          break
      }
      return r * dir
    })
    return list
  })

  /** 拉取当前目录指纹；后端不可达（Mock 态）返回 null */
  async function fetchSig(path: string): Promise<string | null> {
    try {
      const r = await apiDirSig(path)
      return r.sig ?? null
    } catch {
      return null
    }
  }

  /**
   * 进入某目录 / 内部操作后的完整重载：清空选择并记录指纹基线。
   */
  async function load(path: string) {
    currentPath.value = path
    loading.value = true
    selected.value.clear()
    try {
      files.value = await fetchFiles(path)
      dirSig.value = await fetchSig(path)
    } finally {
      loading.value = false
    }
  }

  /**
   * 变更检测刷新（手动点“刷新”或后台轮询共用）：
   * 先比较目录指纹，无变化则不打扰（保留选中/滚动）；有变化才拉最新列表静默替换。
   * @returns 是否检测到改动并完成更新
   */
  async function refresh(): Promise<boolean> {
    if (loading.value) return false // 正在加载时跳过，避免竞态
    const sig = await fetchSig(currentPath.value)
    if (sig === null || sig === dirSig.value) return false // 无改动
    try {
      files.value = await fetchFiles(currentPath.value)
      dirSig.value = sig
      return true
    } catch {
      return false
    }
  }

  function setSort(key: SortKey) {
    if (sortKey.value === key) {
      sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
    } else {
      sortKey.value = key
      sortOrder.value = 'asc'
    }
  }

  function toggleSelect(id: string) {
    const set = new Set(selected.value)
    set.has(id) ? set.delete(id) : set.add(id)
    selected.value = set
  }

  function selectAll() {
    selected.value = new Set(files.value.map((f) => f.id))
  }

  function clearSelect() {
    selected.value = new Set()
  }

  function copy(items: FileItem[], action: 'copy' | 'cut') {
    clipboard.value = { action, items }
  }

  function clearClipboard() {
    clipboard.value = null
  }

  return {
    currentPath,
    files,
    loading,
    selected,
    viewMode,
    sortKey,
    sortOrder,
    clipboard,
    disks,
    selectedItems,
    sortedFiles,
    load,
    refresh,
    startDiskMonitor,
    stopDiskMonitor,
    setSort,
    toggleSelect,
    selectAll,
    clearSelect,
    copy,
    clearClipboard,
  }
})
