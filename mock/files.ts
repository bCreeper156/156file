import type { DiskInfo, FileItem, SidebarEntry } from '@/types'

/** ============================================================
 *  Mock 数据层：模拟本地文件系统
 *  未来 Phase 8 替换为 axios 调用 Rust 后端 API
 *  ============================================================ */

const now = Date.now()
const d = (daysAgo: number, hour = 12) =>
  new Date(now - daysAgo * 86400000 + (hour - 12) * 3600000).toISOString()

let seq = 0

function folder(name: string, path: string, mtime: string, starred = false): FileItem {
  return {
    id: `f-${path}`,
    name,
    path,
    type: 'folder',
    size: 0,
    mtime,
    ext: '',
    starred,
  }
}

function file(
  name: string,
  path: string,
  size: number,
  mtime: string,
  ext: string,
  thumb?: string,
  starred = false,
): FileItem {
  return {
    id: `f-${path}-${++seq}`,
    name,
    path,
    type: 'file',
    size,
    mtime,
    ext,
    thumb,
    starred,
  }
}

/** 彩色渐变占位缩略图（SVG data URI，离线可用） */
export function thumbSVG(from: string, to: string, letter = ''): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="320" height="200" fill="url(#g)"/><text x="160" y="124" font-size="72" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="sans-serif" font-weight="600">${letter}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/** 目录树数据：key = 父目录路径 */
const TREE: Record<string, FileItem[]> = {
  '/': [folder('C盘', '/C盘', d(2)), folder('D盘', '/D盘', d(5))],

  '/C盘': [
    folder('Windows', '/C盘/Windows', d(30)),
    folder('Program Files', '/C盘/Program Files', d(45)),
    folder('Users', '/C盘/Users', d(1)),
    folder('项目', '/C盘/项目', d(1)),
    file('pagefile.sys', '/C盘/pagefile.sys', 4294967296, d(0), 'sys'),
    file('hiberfil.sys', '/C盘/hiberfil.sys', 3221225472, d(0), 'sys'),
  ],

  '/C盘/Windows': [
    folder('System32', '/C盘/Windows/System32', d(30)),
    folder('Fonts', '/C盘/Windows/Fonts', d(90)),
    folder('Temp', '/C盘/Windows/Temp', d(0)),
    file('explorer.exe', '/C盘/Windows/explorer.exe', 4694272, d(30), 'exe'),
    file('notepad.exe', '/C盘/Windows/notepad.exe', 532480, d(30), 'exe'),
    file('win.ini', '/C盘/Windows/win.ini', 924, d(120), 'ini'),
  ],

  '/C盘/Windows/System32': [
    file('kernel32.dll', '/C盘/Windows/System32/kernel32.dll', 1195008, d(30), 'dll'),
    file('ntdll.dll', '/C盘/Windows/System32/ntdll.dll', 2198000, d(30), 'dll'),
    file('cmd.exe', '/C盘/Windows/System32/cmd.exe', 296448, d(30), 'exe'),
    file('drivers', '/C盘/Windows/System32/drivers', 30, d(30), ''),
  ],

  '/C盘/Program Files': [
    folder('Microsoft', '/C盘/Program Files/Microsoft', d(60)),
    folder('Google', '/C盘/Program Files/Google', d(12)),
    folder('Mozilla Firefox', '/C盘/Program Files/Mozilla Firefox', d(15)),
  ],

  '/C盘/Users': [folder('Creeper', '/C盘/Users/Creeper', d(1))],

  '/C盘/Users/Creeper': [
    folder('桌面', '/C盘/Users/Creeper/桌面', d(1), true),
    folder('文档', '/C盘/Users/Creeper/文档', d(2), true),
    folder('图片', '/C盘/Users/Creeper/图片', d(3), true),
    folder('下载', '/C盘/Users/Creeper/下载', d(1)),
    folder('音乐', '/C盘/Users/Creeper/音乐', d(8)),
    folder('视频', '/C盘/Users/Creeper/视频', d(6)),
  ],

  '/C盘/Users/Creeper/桌面': [
    folder('新建文件夹', '/C盘/Users/Creeper/桌面/新建文件夹', d(2)),
    file('笔记.md', '/C盘/Users/Creeper/桌面/笔记.md', 3276, d(2, 9), 'md'),
    file('截图.png', '/C盘/Users/Creeper/桌面/截图.png', 245760, d(1, 20), 'png', thumbSVG('#8E7CF0', '#5E4BC4', '图')),
    file('会议纪要.docx', '/C盘/Users/Creeper/桌面/会议纪要.docx', 18432, d(3), 'docx'),
    file('设计稿.fig', '/C盘/Users/Creeper/桌面/设计稿.fig', 4587520, d(4), 'fig'),
    file('待办清单.txt', '/C盘/Users/Creeper/桌面/待办清单.txt', 890, d(0, 8), 'txt'),
  ],

  '/C盘/Users/Creeper/桌面/新建文件夹': [
    file('临时文件.tmp', '/C盘/Users/Creeper/桌面/新建文件夹/临时文件.tmp', 2048, d(1), 'tmp'),
  ],

  '/C盘/Users/Creeper/文档': [
    folder('Projects', '/C盘/Users/Creeper/文档/Projects', d(4)),
    file('Windows优化教程.md', '/C盘/Users/Creeper/文档/Windows优化教程.md', 12288, d(2, 14), 'md'),
    file('影视飓风工作流学习.md', '/C盘/Users/Creeper/文档/影视飓风工作流学习.md', 18432, d(1, 18), 'md'),
    file('简历.pdf', '/C盘/Users/Creeper/文档/简历.pdf', 524288, d(6), 'pdf'),
    file('预算表.xlsx', '/C盘/Users/Creeper/文档/预算表.xlsx', 38912, d(5), 'xlsx'),
    file('产品路演.pptx', '/C盘/Users/Creeper/文档/产品路演.pptx', 2457600, d(7), 'pptx'),
    file('读书笔记.md', '/C盘/Users/Creeper/文档/读书笔记.md', 8192, d(10), 'md'),
    file('error.log', '/C盘/Users/Creeper/文档/error.log', 204800, d(0, 2), 'log'),
  ],

  '/C盘/Users/Creeper/文档/Projects': [
    folder('blog', '/C盘/Users/Creeper/文档/Projects/blog', d(1)),
    folder('file-manager', '/C盘/Users/Creeper/文档/Projects/file-manager', d(0, 10)),
    file('todolist.ts', '/C盘/Users/Creeper/文档/Projects/todolist.ts', 4096, d(2), 'ts'),
    file('utils.py', '/C盘/Users/Creeper/文档/Projects/utils.py', 1536, d(3), 'py'),
    file('README.md', '/C盘/Users/Creeper/文档/Projects/README.md', 2048, d(3), 'md'),
  ],

  '/C盘/Users/Creeper/文档/Projects/blog': [
    folder('articles', '/C盘/Users/Creeper/文档/Projects/blog/articles', d(1)),
    file('package.json', '/C盘/Users/Creeper/文档/Projects/blog/package.json', 1567, d(1), 'json'),
    file('vite.config.ts', '/C盘/Users/Creeper/文档/Projects/blog/vite.config.ts', 1420, d(1), 'ts'),
    file('index.html', '/C盘/Users/Creeper/文档/Projects/blog/index.html', 642, d(1), 'html'),
  ],

  '/C盘/Users/Creeper/文档/Projects/blog/articles': [
    file('使用Rust构建本地文件管理器.md', '/C盘/Users/Creeper/文档/Projects/blog/articles/使用Rust构建本地文件管理器.md', 9216, d(1, 16), 'md'),
    file('Everything 秒搜原理.md', '/C盘/Users/Creeper/文档/Projects/blog/articles/Everything 秒搜原理.md', 11264, d(1, 11), 'md'),
    file('M3 设计系统实践.md', '/C盘/Users/Creeper/文档/Projects/blog/articles/M3 设计系统实践.md', 13312, d(1, 9), 'md'),
  ],

  '/C盘/Users/Creeper/文档/Projects/file-manager': [
    file('plan.md', '/C盘/Users/Creeper/文档/Projects/file-manager/plan.md', 5120, d(0, 9), 'md'),
    file('AppLayout.vue', '/C盘/Users/Creeper/文档/Projects/file-manager/AppLayout.vue', 8192, d(0, 10), 'vue'),
    file('main.rs', '/C盘/Users/Creeper/文档/Projects/file-manager/main.rs', 6144, d(1), 'rs'),
    file('Cargo.toml', '/C盘/Users/Creeper/文档/Projects/file-manager/Cargo.toml', 768, d(1), 'toml'),
  ],

  '/C盘/Users/Creeper/图片': [
    folder('壁纸', '/C盘/Users/Creeper/图片/壁纸', d(3)),
    folder('截图', '/C盘/Users/Creeper/图片/截图', d(1)),
    file('桌面截图.png', '/C盘/Users/Creeper/图片/桌面截图.png', 512000, d(2), 'png', thumbSVG('#3E8EF7', '#1D5FBF', '屏')),
    file('照片.jpg', '/C盘/Users/Creeper/图片/照片.jpg', 7340032, d(5), 'jpg', thumbSVG('#34C98A', '#1E8C5E', '山')),
    file('动图.gif', '/C盘/Users/Creeper/图片/动图.gif', 1048576, d(8), 'gif', thumbSVG('#F2B84B', '#D98A1F', 'G')),
    file('插画.webp', '/C盘/Users/Creeper/图片/插画.webp', 393216, d(12), 'webp', thumbSVG('#E0708F', '#B04A67', '画')),
  ],

  '/C盘/Users/Creeper/图片/壁纸': [
    file('极简灰.jpg', '/C盘/Users/Creeper/图片/壁纸/极简灰.jpg', 2048000, d(3), 'jpg', thumbSVG('#9AA0A6', '#5F6368', 'W')),
    file('渐变紫.png', '/C盘/Users/Creeper/图片/壁纸/渐变紫.png', 1536000, d(4), 'png', thumbSVG('#B388FF', '#7C4DFF', 'M')),
  ],

  '/C盘/Users/Creeper/图片/截图': [
    file('bug复现.png', '/C盘/Users/Creeper/图片/截图/bug复现.png', 819200, d(1, 15), 'png', thumbSVG('#F26D6D', '#C0392B', '!')),
    file('UI设计.png', '/C盘/Users/Creeper/图片/截图/UI设计.png', 655360, d(2), 'png', thumbSVG('#4DD0E1', '#0097A7', 'U')),
  ],

  '/C盘/Users/Creeper/下载': [
    file('chrome_installer.exe', '/C盘/Users/Creeper/下载/chrome_installer.exe', 104857600, d(1), 'exe'),
    file('node-v20.11.0-x64.msi', '/C盘/Users/Creeper/下载/node-v20.11.0-x64.msi', 25165824, d(3), 'msi'),
    file('资料合集.zip', '/C盘/Users/Creeper/下载/资料合集.zip', 52428800, d(2), 'zip'),
    file('设计素材.7z', '/C盘/Users/Creeper/下载/设计素材.7z', 73400320, d(5), '7z'),
    file('电子书.epub', '/C盘/Users/Creeper/下载/电子书.epub', 2097152, d(6), 'epub'),
    file('安装包.iso', '/C盘/Users/Creeper/下载/安装包.iso', 4294967296, d(9), 'iso'),
  ],

  '/C盘/Users/Creeper/音乐': [
    file('晴天.mp3', '/C盘/Users/Creeper/音乐/晴天.mp3', 5872025, d(8), 'mp3'),
    file('月光.flac', '/C盘/Users/Creeper/音乐/月光.flac', 31457280, d(15), 'flac'),
    file('录音.wav', '/C盘/Users/Creeper/音乐/录音.wav', 6291456, d(20), 'wav'),
  ],

  '/C盘/Users/Creeper/视频': [
    file('产品演示.mp4', '/C盘/Users/Creeper/视频/产品演示.mp4', 262144000, d(6), 'mp4'),
    file('剪辑花絮.webm', '/C盘/Users/Creeper/视频/剪辑花絮.webm', 157286400, d(9), 'webm'),
    file('教程.mkv', '/C盘/Users/Creeper/视频/教程.mkv', 734003200, d(12), 'mkv'),
  ],

  '/C盘/项目': [
    folder('webapp', '/C盘/项目/webapp', d(1)),
    folder('native', '/C盘/项目/native', d(6)),
    file('需求文档.md', '/C盘/项目/需求文档.md', 4096, d(1, 14), 'md'),
    file('技术选型.md', '/C盘/项目/技术选型.md', 3072, d(2), 'md'),
    file('原型.fig', '/C盘/项目/原型.fig', 10485760, d(3), 'fig'),
    file('接口文档.json', '/C盘/项目/接口文档.json', 8192, d(1), 'json'),
    file('样式指南.css', '/C盘/项目/样式指南.css', 6144, d(2), 'css'),
    file('index.ts', '/C盘/项目/index.ts', 2048, d(1), 'ts'),
    file('worker.rs', '/C盘/项目/worker.rs', 5120, d(4), 'rs'),
  ],

  '/C盘/项目/webapp': [
    file('App.vue', '/C盘/项目/webapp/App.vue', 10240, d(1), 'vue'),
    file('router.ts', '/C盘/项目/webapp/router.ts', 1536, d(1), 'ts'),
    file('store.ts', '/C盘/项目/webapp/store.ts', 3072, d(1), 'ts'),
    file('styles.css', '/C盘/项目/webapp/styles.css', 8192, d(1), 'css'),
  ],

  '/C盘/项目/native': [
    file('main.go', '/C盘/项目/native/main.go', 4096, d(6), 'go'),
    file('build.rs', '/C盘/项目/native/build.rs', 1024, d(6), 'rs'),
  ],

  '/D盘': [
    folder('Software', '/D盘/Software', d(5)),
    folder('Games', '/D盘/Games', d(30)),
    folder('影视', '/D盘/影视', d(7)),
    folder('Backup', '/D盘/Backup', d(45)),
    file('pagefile.sys', '/D盘/pagefile.sys', 2147483648, d(0), 'sys'),
  ],

  '/D盘/Software': [
    folder('DevTools', '/D盘/Software/DevTools', d(5)),
    folder('Office', '/D盘/Software/Office', d(60)),
    file('everything.exe', '/D盘/Software/everything.exe', 2818048, d(15), 'exe'),
    file('clash-verge.exe', '/D盘/Software/clash-verge.exe', 52428800, d(8), 'exe'),
    file('配置备份.json', '/D盘/Software/配置备份.json', 4096, d(3), 'json'),
  ],

  '/D盘/Software/DevTools': [
    file('vscode.exe', '/D盘/Software/DevTools/vscode.exe', 88080384, d(5), 'exe'),
    file('rustup-init.exe', '/D盘/Software/DevTools/rustup-init.exe', 12582912, d(20), 'exe'),
    file('ideaIU.exe', '/D盘/Software/DevTools/ideaIU.exe', 734003200, d(30), 'exe'),
  ],

  '/D盘/Games': [
    folder('SteamLibrary', '/D盘/Games/SteamLibrary', d(30)),
    file('存档备份.zip', '/D盘/Games/存档备份.zip', 209715200, d(2), 'zip'),
  ],

  '/D盘/影视': [
    folder('电影', '/D盘/影视/电影', d(7)),
    folder('剧集', '/D盘/影视/剧集', d(12)),
    file('片单.txt', '/D盘/影视/片单.txt', 4096, d(7), 'txt'),
  ],

  '/D盘/影视/电影': [
    file('星际穿越.mp4', '/D盘/影视/电影/星际穿越.mp4', 3221225472, d(7), 'mp4'),
    file('盗梦空间.mkv', '/D盘/影视/电影/盗梦空间.mkv', 4294967296, d(15), 'mkv'),
    file('奥本海默.mp4', '/D盘/影视/电影/奥本海默.mp4', 3758096384, d(20), 'mp4'),
  ],

  '/D盘/影视/剧集': [
    file('第一集.mp4', '/D盘/影视/剧集/第一集.mp4', 1073741824, d(12), 'mp4'),
    file('第二集.mp4', '/D盘/影视/剧集/第二集.mp4', 1073741824, d(11), 'mp4'),
  ],

  '/D盘/Backup': [
    file('系统镜像.iso', '/D盘/Backup/系统镜像.iso', 5368709120, d(45), 'iso'),
    file('照片备份.7z', '/D盘/Backup/照片备份.7z', 4294967296, d(45), '7z'),
  ],
}

/** 盘符信息 */
export const DISKS: DiskInfo[] = [
  { name: 'C盘', total: 512 * 1024 ** 3, used: 419 * 1024 ** 3, free: 93 * 1024 ** 3 },
  { name: 'D盘', total: 1024 * 1024 ** 3, used: 712 * 1024 ** 3, free: 312 * 1024 ** 3 },
]

/** 侧栏：此电脑（盘符）/ 快速访问 / 收藏夹 */
export function getSidebar(): SidebarEntry[] {
  return [
    ...DISKS.map((disk) => ({
      id: `d-${disk.name}`,
      label: disk.name,
      path: `/${disk.name}`,
      icon: '💾',
      type: 'drive' as const,
    })),
    { id: 'q-桌面', label: '桌面', path: '/C盘/Users/Creeper/桌面', icon: '🖥️', type: 'quick' },
    { id: 'q-文档', label: '文档', path: '/C盘/Users/Creeper/文档', icon: '📄', type: 'quick' },
    { id: 'q-图片', label: '图片', path: '/C盘/Users/Creeper/图片', icon: '🖼️', type: 'quick' },
    { id: 'q-下载', label: '下载', path: '/C盘/Users/Creeper/下载', icon: '⬇️', type: 'quick' },
    { id: 'fav-项目', label: '项目', path: '/C盘/项目', icon: '⭐', type: 'favorite' },
    { id: 'fav-学习', label: '学习', path: '/C盘/Users/Creeper/文档/Projects', icon: '⭐', type: 'favorite' },
  ]
}

/** 模拟异步获取目录内容 */
export function fetchFiles(path: string): Promise<FileItem[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(TREE[path] ?? [])
    }, 260)
  })
}

/** 模拟异步获取磁盘信息 */
export function fetchDisks(): Promise<DiskInfo[]> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(DISKS), 120)
  })
}

/** 判断路径是否存在（用于面包屑/导航） */
export function pathExists(path: string): boolean {
  return path in TREE || path === '/' || /^\/[^/]+$/.test(path)
}

/** 查找单个文件（预览页用） */
export function findItem(id: string): FileItem | undefined {
  for (const list of Object.values(TREE)) {
    const found = list.find((item) => item.id === id)
    if (found) return found
  }
  return undefined
}

/** 查找某路径下的文件（用于"定位到文件所在目录"） */
export function findByPath(path: string): FileItem | undefined {
  const parent = path.slice(0, path.lastIndexOf('/'))
  const list = TREE[parent || '/']
  return list?.find((item) => item.path === path)
}

/** 收藏夹（从数据中挑出 starred 的目录） */
export function getFavorites(): SidebarEntry[] {
  const favs: SidebarEntry[] = []
  for (const list of Object.values(TREE)) {
    for (const item of list) {
      if (item.starred && item.type === 'folder') {
        favs.push({
          id: `fav-${item.id}`,
          label: item.name,
          path: item.path,
          icon: '⭐',
          type: 'favorite',
        })
      }
    }
  }
  return favs
}

/** 目录树（侧栏可展开/收起） */
export function getChildFolders(path: string): { label: string; path: string }[] {
  return (TREE[path] ?? [])
    .filter((item) => item.type === 'folder')
    .map((item) => ({ label: item.name, path: item.path }))
}
