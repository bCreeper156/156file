/** 通用工具函数 */

export function formatSize(bytes: number): string {
  if (bytes === 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let v = bytes
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`
}

export function formatTime(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const sameYear = date.getFullYear() === now.getFullYear()
  const pad = (n: number) => String(n).padStart(2, '0')
  const dateStr = sameYear
    ? `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${dateStr} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 支持在线预览的图片格式（浏览器原生解码） */
export const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg']

/** 支持在线播放的视频格式（浏览器可解码时才能播放,见 VideoViewer） */
export const VIDEO_EXTS = ['mp4', 'webm', 'mkv', 'mov', 'm4v', 'wmv', 'avi']

/** 支持在线播放的音频格式（含 Apple/无损/Windows Media 等常见扩展名） */
export const AUDIO_EXTS = ['mp3', 'm4a', 'flac', 'wav', 'aac', 'ogg', 'opus', 'wma']

const DOC_EXTS = ['md', 'markdown', 'txt', 'log', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'epub']
const CODE_EXTS = ['js', 'ts', 'py', 'rs', 'go', 'c', 'cpp', 'json', 'css', 'html', 'vue', 'java', 'toml', 'yaml', 'yml']

/** 文件类型分组，用于图标与筛选 */
export function fileCategory(ext: string, type: string): string {
  if (type === 'folder') return 'folder'
  if (IMAGE_EXTS.includes(ext)) return 'image'
  if (VIDEO_EXTS.includes(ext)) return 'video'
  if (AUDIO_EXTS.includes(ext)) return 'audio'
  if (DOC_EXTS.includes(ext)) return 'doc'
  if (CODE_EXTS.includes(ext)) return 'code'
  return 'other'
}

const EMOJI: Record<string, string> = {
  folder: '📁',
  image: '🖼️',
  video: '🎬',
  audio: '🎵',
  doc: '📄',
  code: '📝',
  archive: '🗜️',
  other: '📦',
}

const ARCHIVE_EXT = ['zip', '7z', 'rar', 'tar', 'gz', 'iso', 'msi', 'exe', 'dmg', 'apk']

export function fileIcon(ext: string, type: string): string {
  if (type === 'folder') return EMOJI.folder
  if (ARCHIVE_EXT.includes(ext)) return EMOJI.archive
  return EMOJI[fileCategory(ext, type)] ?? EMOJI.other
}

/** 类型名称（表格"类型"列） */
export function typeLabel(ext: string, type: string): string {
  if (type === 'folder') return '文件夹'
  const cat = fileCategory(ext, type)
  const map: Record<string, string> = {
    image: '图片',
    video: '视频',
    audio: '音频',
    doc: '文档',
    code: '代码',
    other: '文件',
  }
  return map[cat] ?? '文件'
}

/** 由路径推导面包屑段 */
export function pathSegments(path: string): { label: string; path: string }[] {
  if (!path || path === '/') return []
  const parts = path.split('/').filter(Boolean)
  let acc = ''
  return parts.map((p) => {
    acc += `/${p}`
    return { label: p, path: acc }
  })
}

/** 由完整路径取父路径 */
export function parentPath(path: string): string {
  const idx = path.lastIndexOf('/')
  return idx <= 0 ? '/' : path.slice(0, idx)
}

/** 完整路径取文件名 */
export function basename(path: string): string {
  return path.split('/').pop() ?? path
}

/** 是否音频文件（按扩展名） */
export function isAudio(ext: string): boolean {
  return AUDIO_EXTS.includes(ext)
}

/** 把文件名拆成"主体 + 扩展名"（文件用；文件夹直接整体作为主体） */
export function splitFileName(name: string, isFolder: boolean): { base: string; ext: string } {
  if (isFolder) return { base: name, ext: '' }
  const idx = name.lastIndexOf('.')
  if (idx <= 0) return { base: name, ext: '' }
  return { base: name.slice(0, idx), ext: name.slice(idx + 1) }
}

/** ISO 时间 → <input type="datetime-local"> 需要的本地值（YYYY-MM-DDTHH:mm） */
export function toLocalInputValue(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
