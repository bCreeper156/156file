/** 全局类型定义，对应策划文档「九、Mock 数据格式」 */

export interface FileItem {
  id: string // 唯一标识（路径 hash）
  name: string // 文件名
  path: string // 完整路径
  type: 'file' | 'folder'
  size: number // 字节，文件夹为 0
  mtime: string // ISO 8601
  ext: string // 扩展名（不含点），文件夹为空串
  thumb?: string // 缩略图 URL，可选
  starred?: boolean // 是否收藏
}

export interface DiskInfo {
  name: string // 盘符名，如 "C盘"
  total: number
  used: number
  free: number
}

export interface SidebarEntry {
  id: string
  label: string
  path: string
  icon: string
  type: 'drive' | 'quick' | 'favorite'
}

export interface SearchResultGroup {
  title: string
  engine: string // 'Everything' | 'Tantivy'
  latency: string
  items: FileItem[]
  matchedText?: string
  matchCount?: number
}

/** fs 数据源下，搜索所复用的后端内存索引状态 */
export interface SearchIndexMeta {
  ready: boolean
  building: boolean
  size: number
  partial: boolean
}

export interface AnalyzeNode {
  name: string
  path: string
  size: number
  children?: AnalyzeNode[]
}

export type ViewMode = 'list' | 'grid'
export type SortKey = 'name' | 'size' | 'mtime' | 'type'
export type SortOrder = 'asc' | 'desc'
export type ThemeMode = 'system' | 'light' | 'dark'
/** 强调色主题（色系） */
export type AccentColor = 'purple' | 'blue' | 'red' | 'pink' | 'green' | 'yellow'

/** 统一下拉框（M3Select）选项 */
export interface SelectOption {
  label: string
  value: string | number
  disabled?: boolean
}
