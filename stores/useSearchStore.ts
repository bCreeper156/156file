import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SearchIndexMeta, SearchResultGroup } from '@/types'
import { searchFiles } from '@/api/files'

export type SearchFilter = 'all' | 'image' | 'video' | 'doc' | 'code' | 'audio'

/** 后端索引仍在建立时的自动补查间隔（ms） */
const REFRESH_MS = 1200
/** 单次搜索最多自动补查次数（兜底：索引长期未就绪时停止轮询） */
const REFRESH_MAX = 150

/** 搜索请求序号 / 补查定时器 / 补查次数（模块级：store 为单例） */
let runSeq = 0
let refreshTimer: number | undefined
let refreshCount = 0

export const useSearchStore = defineStore('search', () => {
  const open = ref(false)
  const keyword = ref('')
  const filters = ref<SearchFilter[]>(['all'])
  const groups = ref<SearchResultGroup[]>([])
  const searching = ref(false)
  /** 搜索所复用的后端内存索引状态（fs 数据源） */
  const indexMeta = ref<SearchIndexMeta | null>(null)
  const history = ref<string[]>(JSON.parse(localStorage.getItem('156file:search-history') ?? '[]'))

  /**
   * 执行搜索：结果直接复用后端已建立的内存索引（全盘扫描结果，且随磁盘写入实时更新）。
   * 索引尚在后台建立时（index.partial）会静默定时重查，结果随索引增长自动补全，
   * 不重复展示 loading 骨架，避免闪烁。
   */
  async function run(opts: { silent?: boolean } = {}) {
    const kw = keyword.value.trim()
    window.clearTimeout(refreshTimer)
    if (!kw) {
      runSeq++
      groups.value = []
      indexMeta.value = null
      searching.value = false
      return
    }
    const seq = ++runSeq
    if (!opts.silent) {
      searching.value = true
      refreshCount = 0
    }
    try {
      const res = await searchFiles(kw)
      if (seq !== runSeq) return // 期间已发起更新的搜索，丢弃过期结果
      groups.value = Array.isArray(res?.groups) ? res.groups : []
      indexMeta.value = res?.index ?? null
      if (!opts.silent) pushHistory(kw)
      if (indexMeta.value?.partial && refreshCount < REFRESH_MAX) {
        refreshCount++
        refreshTimer = window.setTimeout(() => void run({ silent: true }), REFRESH_MS)
      }
    } finally {
      if (seq === runSeq && !opts.silent) searching.value = false
    }
  }

  function pushHistory(kw: string) {
    history.value = [kw, ...history.value.filter((h) => h !== kw)].slice(0, 10)
    localStorage.setItem('156file:search-history', JSON.stringify(history.value))
  }

  function removeHistory(kw: string) {
    history.value = history.value.filter((h) => h !== kw)
    localStorage.setItem('156file:search-history', JSON.stringify(history.value))
  }

  function clearHistory() {
    history.value = []
    localStorage.removeItem('156file:search-history')
  }

  function openOverlay() {
    open.value = true
  }

  function closeOverlay() {
    window.clearTimeout(refreshTimer)
    runSeq++
    open.value = false
    keyword.value = ''
    groups.value = []
    indexMeta.value = null
    searching.value = false
  }

  return {
    open,
    keyword,
    filters,
    groups,
    searching,
    indexMeta,
    history,
    run,
    pushHistory,
    removeHistory,
    clearHistory,
    openOverlay,
    closeOverlay,
  }
})
