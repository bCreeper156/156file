import type { SearchResultGroup } from '@/types'
import { thumbSVG } from './files'

/** ============================================================
 *  搜索 Mock：文件名匹配（Everything） + 内容匹配（Tantivy）
 *  ============================================================ */

export interface MockSearchResult {
  groups: SearchResultGroup[]
}

const everythingPool = [
  { name: 'Windows优化教程.md', path: 'D:\\Projects\\blog\\articles\\', mtime: '2026-08-28T14:00:00', ext: 'md' },
  { name: 'Windows工具合集', path: 'D:\\Software\\', mtime: '2026-08-01T09:00:00', ext: '' },
  { name: 'Everything 秒搜原理.md', path: 'D:\\Projects\\blog\\articles\\', mtime: '2026-08-27T11:00:00', ext: 'md' },
  { name: 'M3 设计系统实践.md', path: 'D:\\Projects\\blog\\articles\\', mtime: '2026-08-26T09:00:00', ext: 'md' },
  { name: '使用Rust构建本地文件管理器.md', path: 'D:\\Projects\\blog\\articles\\', mtime: '2026-08-25T16:00:00', ext: 'md' },
  { name: '影视飓风工作流学习.md', path: 'D:\\Documents\\', mtime: '2026-08-29T18:00:00', ext: 'md' },
  { name: '读书笔记.md', path: 'D:\\Documents\\', mtime: '2026-08-20T10:00:00', ext: 'md' },
  { name: '需求文档.md', path: 'D:\\Projects\\webapp\\', mtime: '2026-08-29T14:00:00', ext: 'md' },
  { name: '技术选型.md', path: 'D:\\Projects\\webapp\\', mtime: '2026-08-28T10:00:00', ext: 'md' },
  { name: 'plan.md', path: 'D:\\Projects\\file-manager\\', mtime: '2026-08-30T09:00:00', ext: 'md' },
]

const tantivyPool = [
  {
    name: '影视飓风工作流学习.md',
    path: 'D:\\Documents\\',
    mtime: '2026-08-29T18:00:00',
    ext: 'md',
    matchText: '优化',
    matchCount: 3,
  },
  {
    name: 'Windows优化教程.md',
    path: 'D:\\Projects\\blog\\articles\\',
    mtime: '2026-08-28T14:00:00',
    ext: 'md',
    matchText: '优化',
    matchCount: 5,
  },
  {
    name: '读书笔记.md',
    path: 'D:\\Documents\\',
    mtime: '2026-08-20T10:00:00',
    ext: 'md',
    matchText: '优化',
    matchCount: 1,
  },
]

export function mockSearch(keyword: string): Promise<MockSearchResult> {
  return new Promise((resolve) => {
    const t = Math.max(200, Math.min(1200, keyword.length * 90 + 300))
    setTimeout(() => {
      const kw = keyword.toLowerCase()
      const nameHits = everythingPool.filter(
        (f) => f.name.toLowerCase().includes(kw) || f.path.toLowerCase().includes(kw),
      )
      const contentHits = keyword
        ? tantivyPool.filter((f) => f.matchText.includes(keyword) || f.name.toLowerCase().includes(kw))
        : []

      const groups: SearchResultGroup[] = []
      if (nameHits.length) {
        groups.push({
          title: '文件名匹配',
          engine: 'Everything',
          latency: '0.02s',
          items: nameHits.map((f, i) => ({
            id: `s-e-${i}`,
            name: f.name,
            path: f.path + f.name,
            type: f.ext ? 'file' : 'folder',
            size: 0,
            mtime: f.mtime,
            ext: f.ext,
            thumb: f.ext === 'png' || f.ext === 'jpg' ? thumbSVG('#8E7CF0', '#5E4BC4', '图') : undefined,
          })),
        })
      }
      if (contentHits.length) {
        groups.push({
          title: '内容匹配',
          engine: 'Tantivy',
          latency: '0.8s',
          items: contentHits.map((f, i) => ({
            id: `s-c-${i}`,
            name: f.name,
            path: f.path + f.name,
            type: 'file',
            size: 0,
            mtime: f.mtime,
            ext: f.ext,
          })),
          matchedText: keyword,
          matchCount: contentHits[0].matchCount,
        })
      }
      resolve({ groups })
    }, t)
  })
}
