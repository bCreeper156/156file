/**
 * 文件操作 API：重命名 / 回收站 / 彻底删除 / 属性 / 音频元数据。
 * 这些是真实文件系统变更，不做 Mock 降级 —— 后端不可达时直接抛错由调用方提示。
 */
import { apiGet, apiPost } from './client'

export interface FileAttrCaps {
  readonly: boolean
  hidden: boolean
  createdAt: boolean
  modifiedAt: boolean
}

export interface FileAttrs {
  readonly: boolean
  hidden: boolean
  createdAt: string
  modifiedAt: string
  /** 当前系统支持修改哪些属性 */
  caps?: FileAttrCaps
}

export interface AudioMetaFields {
  title: string
  artist: string
  album: string
  composer: string
  lyricist: string
  arranger: string
  genre: string
  year: string
  comment: string
  lyrics: string
}

export interface AudioMetaCover {
  mime: string
  base64: string
}

export interface AudioMeta {
  writable: boolean
  container: string
  fields: AudioMetaFields
  cover: AudioMetaCover | null
}

/** 封面修改方式：keep=不动 / set=替换 / remove=删除 */
export interface AudioCoverPayload {
  mode: 'keep' | 'set' | 'remove'
  mime?: string
  base64?: string
}

/** 重命名 */
export async function apiRename(path: string, name: string): Promise<{ ok: boolean; path: string }> {
  return apiPost('/fs/rename', { path, name })
}

/** 目录内容签名：判断某目录是否有外部改动（无改动时 sig 恒定，避免反复拉取列表） */
export async function apiDirSig(path: string): Promise<{ sig: string; count: number }> {
  return apiGet(`/changesig?path=${encodeURIComponent(path)}`)
}

/** 移入回收站 */
export async function apiTrash(path: string): Promise<{ ok: boolean; source: string }> {
  return apiPost('/fs/trash', { path })
}

/** 彻底删除（不可恢复） */
export async function apiPurge(path: string): Promise<{ ok: boolean }> {
  return apiPost('/fs/purge', { path })
}

/** 使用系统默认程序打开（文件 / 文件夹） */
export async function apiOpenLocal(path: string): Promise<{ ok: boolean }> {
  return apiPost('/fs/open', { path })
}

/** 新建文件夹 / 空文本文件 */
export async function apiCreateEntry(
  dir: string,
  name: string,
  kind: 'folder' | 'file',
): Promise<{ ok: boolean; path: string; type: string }> {
  return apiPost('/fs/new', { dir, name, kind })
}

/** 粘贴：把剪贴板中的若干项 复制/移动 到目标目录 */
export async function apiPaste(
  dest: string,
  action: 'copy' | 'cut',
  items: { path: string; name: string; type: string }[],
): Promise<{ ok: boolean; moved: number; copied: number; skipped: number }> {
  return apiPost('/fs/paste', { dest, action, items })
}

/** 读取文件属性（只读/隐藏/创建时间/修改时间） */
export async function apiReadAttrs(path: string): Promise<FileAttrs> {
  return apiGet(`/fs/attrs?path=${encodeURIComponent(path)}`)
}

/** 写入文件属性（只传需要修改的字段） */
export async function apiWriteAttrs(
  path: string,
  attrs: Partial<FileAttrs>,
): Promise<FileAttrs> {
  return apiPost('/fs/attrs', { path, attrs })
}

/** 读取音频元数据（含歌词 / 封面 base64） */
export async function apiReadAudioMeta(path: string): Promise<AudioMeta> {
  return apiGet(`/meta/read?path=${encodeURIComponent(path)}`)
}

/** 写入音频元数据 */
export async function apiWriteAudioMeta(
  path: string,
  fields: Partial<AudioMetaFields>,
  cover: AudioCoverPayload,
): Promise<{ ok: boolean }> {
  return apiPost('/meta/write', { path, fields, cover })
}
