/**
 * 真实数据接入层：调用本地 Node 服务读取真实文件系统。
 * 后端不可达时自动降级为 Mock 数据，保证 UI 可演示。
 */
import { ApiError, apiGet, fileUrl } from './client'
import type {
  AnalyzeNode,
  FileItem,
  SearchIndexMeta,
  SearchResultGroup,
  SidebarEntry,
} from '@/types'
import {
  fetchFiles as mockFiles,
  fetchDisks as mockDisks,
  getSidebar as mockSidebar,
  getFavorites as mockFavs,
  getChildFolders as mockChildren,
  pathExists as mockExists,
  findItem as mockFind,
} from '@/mock/files'
import { mockSearch } from '@/mock/search'
import { analyzeScan as mockAnalyze } from '@/mock/analyze'

export interface DiskInfo {
  name: string
  total: number
  used: number
  free: number
}

export interface AnalyzeFile {
  name: string
  path: string
  size: number
}

export interface AnalyzeResult {
  node: AnalyzeNode
  files: AnalyzeFile[]
  scanned: number
  aborted: boolean
}

/**
 * 鉴权失败（401）不降级到 Mock —— 直接抛错,
 * 由 client 的全局 401 处理器统一跳转登录页。
 */
function rethrowIfAuth(e: unknown): void {
  if (e instanceof ApiError && e.isAuth) throw e
}

/** 列目录（真实） */
export async function fetchFiles(webPath: string): Promise<FileItem[]> {
  try {
    return await apiGet<FileItem[]>(`/files?path=${encodeURIComponent(webPath)}`)
  } catch (e) {
    rethrowIfAuth(e)
    return mockFiles(webPath)
  }
}

/** 磁盘信息（真实容量） */
export async function fetchDisks(): Promise<DiskInfo[]> {
  try {
    return await apiGet<DiskInfo[]>('/disks')
  } catch (e) {
    rethrowIfAuth(e)
    return mockDisks()
  }
}

/** 侧栏数据：此电脑盘符 + 快速访问 + 收藏（真实用户目录） */
export async function getSidebarData(): Promise<{
  disks: DiskInfo[]
  quick: SidebarEntry[]
  favorites: SidebarEntry[]
}> {
  try {
    const [disks, sb] = await Promise.all([
      apiGet<DiskInfo[]>('/disks'),
      apiGet<{ quick: SidebarEntry[]; favorites: SidebarEntry[] }>('/sidebar'),
    ])
    return { disks, quick: sb.quick, favorites: sb.favorites }
  } catch (e) {
    rethrowIfAuth(e)
    return {
      disks: await mockDisks(),
      quick: mockSidebar().filter((e) => e.type === 'quick'),
      favorites: mockFavs(),
    }
  }
}

/** 面包屑同级目录（真实） */
export async function getChildFolders(webPath: string): Promise<{ label: string; path: string }[]> {
  try {
    const items = await apiGet<FileItem[]>(`/files?path=${encodeURIComponent(webPath)}`)
    return items
      .filter((i) => i.type === 'folder')
      .map((i) => ({ label: i.name, path: i.path }))
  } catch (e) {
    rethrowIfAuth(e)
    return mockChildren(webPath)
  }
}

/** 路径是否存在（真实） */
export async function pathExists(webPath: string): Promise<boolean> {
  try {
    return await apiGet<boolean>(`/exists?path=${encodeURIComponent(webPath)}`)
  } catch (e) {
    rethrowIfAuth(e)
    return mockExists(webPath)
  }
}

/** 单文件信息（预览页用，path 即 id） */
export async function fetchItem(webPath: string): Promise<FileItem | null> {
  try {
    return await apiGet<FileItem>(`/item?path=${encodeURIComponent(webPath)}`)
  } catch (e) {
    rethrowIfAuth(e)
    return mockFind(webPath) ?? null
  }
}

/**
 * 搜索（Everything 索引秒级；fs 数据源复用后端已建立的内存索引）。
 * 返回的 index.partial 表示索引仍在后台建立、结果可能不完整，
 * 调用方可稍后重查以补全。
 */
export async function searchFiles(
  kw: string,
): Promise<{ groups: SearchResultGroup[]; index?: SearchIndexMeta }> {
  try {
    return await apiGet<{ groups: SearchResultGroup[]; index?: SearchIndexMeta }>(
      `/search?q=${encodeURIComponent(kw)}`,
    )
  } catch (e) {
    rethrowIfAuth(e)
    return mockSearch(kw)
  }
}

/** 大文件分析（真实遍历） */
export async function analyzeScan(webPath: string): Promise<AnalyzeResult> {
  try {
    return await apiGet<AnalyzeResult>(`/analyze?path=${encodeURIComponent(webPath)}`)
  } catch (e) {
    rethrowIfAuth(e)
    const node = await mockAnalyze(webPath, () => {})
    return { node, files: [], scanned: 0, aborted: false }
  }
}

/** 读取文本文件内容（真实），失败返回空串 */
export async function getContent(webPath: string, max = 2 * 1024 * 1024): Promise<string> {
  try {
    const res = await fetch(fileUrl(webPath, 'content', max))
    if (!res.ok) return ''
    const data = await res.json()
    return typeof data?.content === 'string' ? data.content : ''
  } catch {
    return ''
  }
}

/** base64 解码为字节数组 */
function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

/** 读取文件原始字节（真实），供按任意编码解码；失败返回 null */
export async function getContentBytes(
  webPath: string,
  max = 2 * 1024 * 1024,
): Promise<Uint8Array | null> {
  try {
    const res = await fetch(fileUrl(webPath, 'textbytes', max))
    if (!res.ok) return null
    const data = await res.json()
    return typeof data?.data === 'string' ? fromBase64(data.data) : null
  } catch {
    return null
  }
}

export { fileUrl }
