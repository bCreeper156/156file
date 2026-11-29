import { AUDIO_EXTS, IMAGE_EXTS, VIDEO_EXTS } from '@/utils/format'

/** ============================================================
 *  Viewer 注册表（仿 Cloudreve File Applications）
 *  扩展名 → 候选查看器列表，支持"记住"选择（localStorage）
 *  ============================================================ */

export type ViewerName =
  | 'image'
  | 'pdf'
  | 'markdown'
  | 'monaco'
  | 'video'
  | 'audio'
  | 'office'
  | 'text'
  | 'epub'
  | 'download'

export interface ViewerCandidate {
  name: ViewerName
  label: string
  /** 是否为外部嵌入型（需要公网 URL） */
  external?: boolean
}

/** 把一组扩展名统一映射到同一查看器 */
function group(exts: string[], name: ViewerName, label: string): Record<string, ViewerCandidate[]> {
  return Object.fromEntries(exts.map((e) => [e, [{ name, label }]]))
}

/** 默认注册表（策划文档 7.2） */
const DEFAULT_REGISTRY: Record<string, ViewerCandidate[]> = {
  ...group(IMAGE_EXTS, 'image', '图片查看器'),
  ...group(AUDIO_EXTS, 'audio', '音频播放'),
  ...group(VIDEO_EXTS, 'video', '视频播放'),

  pdf: [{ name: 'pdf', label: 'PDF 阅读器' }],

  md: [{ name: 'markdown', label: 'Markdown 渲染' }],
  markdown: [{ name: 'markdown', label: 'Markdown 渲染' }],

  js: [{ name: 'monaco', label: '代码高亮查看' }],
  ts: [{ name: 'monaco', label: '代码高亮查看' }],
  py: [{ name: 'monaco', label: '代码高亮查看' }],
  rs: [{ name: 'monaco', label: '代码高亮查看' }],
  go: [{ name: 'monaco', label: '代码高亮查看' }],
  c: [{ name: 'monaco', label: '代码高亮查看' }],
  cpp: [{ name: 'monaco', label: '代码高亮查看' }],
  json: [{ name: 'monaco', label: '代码高亮查看' }],
  css: [{ name: 'monaco', label: '代码高亮查看' }],
  html: [{ name: 'monaco', label: '代码高亮查看' }],
  vue: [{ name: 'monaco', label: '代码高亮查看' }],
  java: [{ name: 'monaco', label: '代码高亮查看' }],
  toml: [{ name: 'monaco', label: '代码高亮查看' }],
  yaml: [{ name: 'monaco', label: '代码高亮查看' }],
  yml: [{ name: 'monaco', label: '代码高亮查看' }],
  sh: [{ name: 'monaco', label: '代码高亮查看' }],
  bat: [{ name: 'monaco', label: '代码高亮查看' }],

  docx: [
    { name: 'office', label: 'Office Online', external: true },
    { name: 'office', label: 'Google Docs', external: true },
    { name: 'download', label: '下载' },
  ],
  xlsx: [
    { name: 'office', label: 'Office Online', external: true },
    { name: 'office', label: 'Google Docs', external: true },
    { name: 'download', label: '下载' },
  ],
  pptx: [
    { name: 'office', label: 'Office Online', external: true },
    { name: 'office', label: 'Google Docs', external: true },
    { name: 'download', label: '下载' },
  ],
  doc: [{ name: 'office', label: 'Office Online', external: true }, { name: 'download', label: '下载' }],
  xls: [{ name: 'office', label: 'Office Online', external: true }, { name: 'download', label: '下载' }],
  ppt: [{ name: 'office', label: 'Office Online', external: true }, { name: 'download', label: '下载' }],

  epub: [{ name: 'epub', label: 'EPUB 阅读器' }],

  txt: [{ name: 'text', label: '文本查看' }],
  log: [{ name: 'text', label: '文本查看' }],
  cfg: [{ name: 'text', label: '文本查看' }],
  ini: [{ name: 'text', label: '文本查看' }],
  csv: [{ name: 'text', label: '文本查看' }],

  zip: [{ name: 'download', label: '下载' }],
  '7z': [{ name: 'download', label: '下载' }],
  rar: [{ name: 'download', label: '下载' }],
  tar: [{ name: 'download', label: '下载' }],
  gz: [{ name: 'download', label: '下载' }],
  iso: [{ name: 'download', label: '下载' }],
  exe: [{ name: 'download', label: '下载' }],
  msi: [{ name: 'download', label: '下载' }],
  sys: [{ name: 'download', label: '下载' }],
  dll: [{ name: 'download', label: '下载' }],
  tmp: [{ name: 'download', label: '下载' }],
  fig: [{ name: 'download', label: '下载' }],
}

const MEMORY_KEY = '156file:openwith'

/** 读取"记住"的打开方式 */
export function getRemembered(ext: string): ViewerName | null {
  try {
    const mem = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? '{}')
    return mem[`.${ext}`] ?? null
  } catch {
    return null
  }
}

/** 记住打开方式 */
export function remember(ext: string, viewer: ViewerName) {
  try {
    const mem = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? '{}')
    mem[`.${ext}`] = viewer
    localStorage.setItem(MEMORY_KEY, JSON.stringify(mem))
  } catch {
    /* ignore */
  }
}

/** 清除所有记忆（设置页"重置记忆"） */
export function resetAllMemory() {
  localStorage.removeItem(MEMORY_KEY)
}

/** 获取某扩展名的候选查看器（含记住的排到最前） */
export function getCandidates(ext: string): ViewerCandidate[] {
  const list = DEFAULT_REGISTRY[ext] ?? []
  const remembered = getRemembered(ext)
  if (!remembered) return list
  const idx = list.findIndex((c) => c.name === remembered)
  if (idx <= 0) return list
  return [list[idx], ...list.slice(0, idx), ...list.slice(idx + 1)]
}

export function hasCandidates(ext: string): boolean {
  return (DEFAULT_REGISTRY[ext]?.length ?? 0) > 0
}

/** 默认查看器名（列表第一个） */
export function defaultViewer(ext: string): ViewerName {
  return getCandidates(ext)[0]?.name ?? 'download'
}

/** 判断是否可预览（非"仅下载"） */
export function isPreviewable(ext: string): boolean {
  const v = defaultViewer(ext)
  return v !== 'download' && v !== 'office'
}
