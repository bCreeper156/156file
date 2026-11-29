import type { AnalyzeNode } from '@/types'

/** ============================================================
 *  大文件分析 Mock：按文件夹层级组织空间占用
 *  ============================================================ */

export const ANALYZE_TREE: Record<string, AnalyzeNode> = {
  '/C盘': {
    name: 'C盘',
    path: '/C盘',
    size: 419 * 1024 ** 3,
    children: [
      {
        name: 'Windows',
        path: '/C盘/Windows',
        size: 142 * 1024 ** 3,
        children: [
          { name: 'System32', path: '/C盘/Windows/System32', size: 98 * 1024 ** 3 },
          { name: 'WinSxS', path: '/C盘/Windows/WinSxS', size: 36 * 1024 ** 3 },
          { name: 'Installer', path: '/C盘/Windows/Installer', size: 8 * 1024 ** 3 },
        ],
      },
      {
        name: 'Users',
        path: '/C盘/Users',
        size: 168 * 1024 ** 3,
        children: [
          {
            name: 'Creeper',
            path: '/C盘/Users/Creeper',
            size: 152 * 1024 ** 3,
            children: [
              { name: '视频', path: '/C盘/Users/Creeper/视频', size: 78 * 1024 ** 3 },
              { name: '图片', path: '/C盘/Users/Creeper/图片', size: 41 * 1024 ** 3 },
              { name: '下载', path: '/C盘/Users/Creeper/下载', size: 26 * 1024 ** 3 },
              { name: '文档', path: '/C盘/Users/Creeper/文档', size: 7 * 1024 ** 3 },
            ],
          },
          { name: 'Public', path: '/C盘/Users/Public', size: 16 * 1024 ** 3 },
        ],
      },
      {
        name: 'Program Files',
        path: '/C盘/Program Files',
        size: 72 * 1024 ** 3,
        children: [
          { name: 'Google', path: '/C盘/Program Files/Google', size: 28 * 1024 ** 3 },
          { name: 'Microsoft', path: '/C盘/Program Files/Microsoft', size: 31 * 1024 ** 3 },
          { name: 'Mozilla Firefox', path: '/C盘/Program Files/Mozilla Firefox', size: 13 * 1024 ** 3 },
        ],
      },
      { name: '项目', path: '/C盘/项目', size: 21 * 1024 ** 3 },
      { name: 'pagefile.sys', path: '/C盘/pagefile.sys', size: 4 * 1024 ** 3 },
      { name: 'hiberfil.sys', path: '/C盘/hiberfil.sys', size: 3 * 1024 ** 3 },
    ],
  },
  '/D盘': {
    name: 'D盘',
    path: '/D盘',
    size: 712 * 1024 ** 3,
    children: [
      {
        name: '影视',
        path: '/D盘/影视',
        size: 246 * 1024 ** 3,
        children: [
          { name: '电影', path: '/D盘/影视/电影', size: 178 * 1024 ** 3 },
          { name: '剧集', path: '/D盘/影视/剧集', size: 68 * 1024 ** 3 },
        ],
      },
      {
        name: 'Games',
        path: '/D盘/Games',
        size: 158 * 1024 ** 3,
        children: [
          { name: 'SteamLibrary', path: '/D盘/Games/SteamLibrary', size: 148 * 1024 ** 3 },
        ],
      },
      {
        name: 'Software',
        path: '/D盘/Software',
        size: 128 * 1024 ** 3,
        children: [{ name: 'DevTools', path: '/D盘/Software/DevTools', size: 96 * 1024 ** 3 }],
      },
      { name: 'Backup', path: '/D盘/Backup', size: 178 * 1024 ** 3 },
      { name: 'pagefile.sys', path: '/D盘/pagefile.sys', size: 2 * 1024 ** 3 },
    ],
  },
}

/** 文件列表（按大小降序，供表格展示） */
export function flattenNodes(node: AnalyzeNode, depth = 0): (AnalyzeNode & { depth: number })[] {
  const out: (AnalyzeNode & { depth: number })[] = [{ ...node, depth }]
  if (node.children) {
    for (const child of [...node.children].sort((a, b) => b.size - a.size)) {
      out.push(...flattenNodes(child, depth + 1))
    }
  }
  return out
}

export function analyzeScan(path: string, onProgress?: (done: number, total: number) => void): Promise<AnalyzeNode> {
  return new Promise((resolve) => {
    let done = 0
    const total = 6
    const timer = setInterval(() => {
      done++
      onProgress?.(done, total)
      if (done >= total) {
        clearInterval(timer)
        resolve(ANALYZE_TREE[path] ?? { name: path.split('/').pop() || '磁盘', path, size: 0, children: [] })
      }
    }, 220)
  })
}
