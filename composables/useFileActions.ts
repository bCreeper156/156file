import { useRouter } from 'vue-router'
import { h } from 'vue'
import { useDialog, useMessage } from 'naive-ui'
import type { FileItem } from '@/types'
import { useFileStore } from '@/stores/useFileStore'
import { useFileDialogsStore } from '@/stores/useFileDialogsStore'
import { usePlayerStore } from '@/stores/usePlayerStore'
import { apiOpenLocal, apiPurge, apiPaste, apiTrash } from '@/api/ops'
import { fileUrl, triggerDownload } from '@/api/client'
import { defaultViewer } from '@/viewers/registry'
import { basename } from '@/utils/format'
import type { DropdownOption } from 'naive-ui'
/** ============================================================
 *  文件操作共享逻辑：打开方式、右键菜单
 *  （菜单项：打开 / 使用本地程序打开 / 新建 / 剪切 / 复制 /
 *   粘贴 / 重命名 / 删除 / 彻底删除 / 属性；
 *   新建、粘贴属目录级操作，见空白区菜单）
 *  ============================================================ */

export function useFileActions() {
  const router = useRouter()
  const message = useMessage()
  const dialog = useDialog()
  const fileStore = useFileStore()
  const dialogs = useFileDialogsStore()
  const player = usePlayerStore()

  /** 导航到文件夹 */
  function enterFolder(item: FileItem) {
    router.push({ path: '/', query: { path: item.path } })
  }

  /** 下载文件：直接触发浏览器下载（走后端 /api/download，带 Content-Disposition） */
  function downloadFile(item: FileItem) {
    triggerDownload(fileUrl(item.path, 'download'), item.name)
  }

  /** 打开文件：无内置预览器的类型（如 exe/zip）直接下载，其余进入软件内置预览页 */
  function openFile(item: FileItem) {
    if (defaultViewer(item.ext) === 'download') {
      downloadFile(item)
      return
    }
    router.push(`/preview/${encodeURIComponent(item.id)}`)
  }

  /** 统一入口：文件夹进入，文件走内置预览 */
  function openItem(item: FileItem) {
    if (item.type === 'folder') enterFolder(item)
    else openFile(item)
  }

  /** 使用系统默认程序打开（文件 / 文件夹），失败时提示 */
  async function openLocal(item: FileItem) {
    try {
      await apiOpenLocal(item.path)
    } catch (e) {
      message.error(e instanceof Error ? e.message : '打开失败')
    }
  }

  /** 复制/剪切到应用内剪贴板 */
  function copyItem(item: FileItem, action: 'copy' | 'cut') {
    fileStore.copy([item], action)
    message.success(action === 'copy' ? `已复制「${item.name}」` : `已剪切「${item.name}」，在目标位置右键粘贴`)
  }

  /** 批量复制/剪切到应用内剪贴板 */
  function copyItems(items: FileItem[], action: 'copy' | 'cut') {
    if (!items.length) return
    fileStore.copy(items, action)
    message.success(
      action === 'copy'
        ? `已复制 ${items.length} 项`
        : `已剪切 ${items.length} 项，在目标位置右键粘贴`,
    )
  }

  /** 粘贴剪贴板内容到指定目录（复制或剪切后的移动） */
  async function paste(dest: string) {
    const cl = fileStore.clipboard
    if (!cl || !cl.items.length) {
      message.info('剪贴板为空，请先复制或剪切')
      return
    }
    const n = cl.items.length
    try {
      const payload = cl.items.map((i) => ({ path: i.path, name: i.name, type: i.type }))
      const r = await apiPaste(dest, cl.action, payload)
      if (cl.action === 'cut') fileStore.clearClipboard()
      const done = r.moved + r.copied
      message.success(
        done === n
          ? `已${cl.action === 'cut' ? '移动' : '复制'} ${n} 项`
          : `已${cl.action === 'cut' ? '移动' : '复制'} ${done} 项，跳过 ${r.skipped} 项`,
      )
      await fileStore.load(dest)
    } catch (e) {
      message.error(e instanceof Error ? e.message : '粘贴失败')
    }
  }

  /** 打开新建（文件夹 / 文本文件）对话框 */
  function create(kind: 'folder' | 'file') {
    dialogs.openCreate(fileStore.currentPath, kind)
  }

  /** 重命名（打开重命名对话框） */
  function rename(item: FileItem) {
    dialogs.openRename(item)
  }

  /** 属性（可改名称/时间/只读/隐藏，音乐文件另含标签与封面） */
  function showProperties(item: FileItem) {
    dialogs.openProperties(item)
  }

  /** 目录级"属性"：把当前所在文件夹当作一个 folder 项打开 */
  function showFolderProperties() {
    const dir = fileStore.currentPath
    dialogs.openProperties({
      id: dir,
      name: basename(dir) || '此电脑',
      path: dir,
      type: 'folder',
      size: 0,
      mtime: '',
      ext: '',
    })
  }

  /** 条目右键菜单 */
  function contextMenuOptions(item: FileItem): DropdownOption[] {
    return [
      { label: '打开', key: 'open' },
      { label: '使用本地程序打开', key: 'openlocal' },
      { type: 'divider', key: 'd1' },
      { label: '剪切', key: 'cut' },
      { label: '复制', key: 'copy' },
      { type: 'divider', key: 'd2' },
      { label: '重命名', key: 'rename' },
      { type: 'divider', key: 'd3' },
      { label: '删除（移入回收站）', key: 'delete' },
      { label: '彻底删除', key: 'purge', props: { style: 'color: var(--md-sys-color-error);' } },
      { type: 'divider', key: 'd4' },
      { label: '属性', key: 'props' },
    ]
  }

  /** 批量操作右键菜单（勾选多个条目时使用，只保留可批量执行的项） */
  function batchMenuOptions(count: number): DropdownOption[] {
    return [
      { label: `剪切 ${count} 项`, key: 'cut' },
      { label: `复制 ${count} 项`, key: 'copy' },
      { type: 'divider', key: 'bd1' },
      { label: '删除（移入回收站）', key: 'delete' },
      { label: '彻底删除', key: 'purge', props: { style: 'color: var(--md-sys-color-error);' } },
    ]
  }

  /** 待删除的目录/文件若正在播放（或其父目录含当前曲目）则先停止播放 */
  function stopIfPlaying(path: string) {
    const cur = player.current
    if (cur && (cur.path === path || cur.path.startsWith(path + '/'))) player.stop()
  }

  /** C 盘判断：web 路径以 `/C盘`（不区分大小写）开头即视为 C 盘 */
  function isCDrive(path: string): boolean {
    return /^\/c盘(?:\/|$)/i.test(path)
  }

  /** C 盘特殊警告文案 */
  const CDRIVE_WARNING = '您现在正在删除C盘的文件，你删除的文件很有可能是系统文件，请三思而后行！'

  /** C 盘彻底删除的二次强确认（红色强调） */
  const PURGE_WARNING_COLOR = '#d03050'

  /** 删除（带确认）：permanent=false 移入回收站，true 则彻底删除不可恢复 */
  function requestDelete(item: FileItem, permanent: boolean) {
    const verb = permanent ? '彻底删除' : '移入回收站'
    const scope = item.type === 'folder' ? '文件夹' : '文件'
    const onCDrive = isCDrive(item.path)
    const confirmText = `确定要将${scope}「${item.name}」${verb}吗？${
      permanent ? '此操作不可恢复！' : '删除后可在系统回收站中还原。'
    }`
    // C 盘删除时首行警告标红加粗
    const content = onCDrive
      ? () =>
          h('div', { style: 'white-space: pre-line;' }, [
            h(
              'span',
              { style: 'color: var(--md-sys-color-error); font-weight: 700;' },
              CDRIVE_WARNING,
            ),
            `\n\n${confirmText}`,
          ])
      : confirmText

    /** 真正执行删除：含成功提示 / 停播 / 刷新 / 失败提示 */
    async function performDelete() {
      try {
        if (permanent) await apiPurge(item.path)
        else await apiTrash(item.path)
        message.success(`已${verb}「${item.name}」`)
        stopIfPlaying(item.path)
        await fileStore.load(fileStore.currentPath)
      } catch (e) {
        message.error(e instanceof Error ? e.message : `${verb}失败`)
      }
    }

    dialog.warning({
      title: verb,
      content,
      positiveText: '确定',
      negativeText: '取消',
      onPositiveClick: async () => {
        // C 盘彻底删除：确认后再弹一次强确认（文案与确认按钮标红），二次确认才真正删除
        if (permanent && onCDrive) {
          dialog.warning({
            title: '再次确认',
            content: () =>
              h('div', { style: `color: ${PURGE_WARNING_COLOR};` }, [
                '您确定要删除该文件吗？这真的',
                h('b', { style: `color: ${PURGE_WARNING_COLOR};` }, '无法恢复'),
                '！',
              ]),
            positiveText: '确定删除',
            negativeText: '取消',
            positiveButtonProps: { color: PURGE_WARNING_COLOR },
            onPositiveClick: () => performDelete(),
          })
          return
        }
        await performDelete()
      },
    })
  }

  function handleMenuSelect(key: string, item: FileItem) {
    switch (key) {
      case 'open':
        openItem(item)
        break
      case 'openlocal':
        void openLocal(item)
        break
      case 'cut':
        copyItem(item, 'cut')
        break
      case 'copy':
        copyItem(item, 'copy')
        break
      case 'rename':
        rename(item)
        break
      case 'delete':
        requestDelete(item, false)
        break
      case 'purge':
        requestDelete(item, true)
        break
      case 'props':
        showProperties(item)
        break
    }
  }

  /** 批量删除（带确认）：permanent=false 移入回收站，true 则彻底删除不可恢复 */
  function requestDeleteMany(items: FileItem[], permanent: boolean) {
    if (!items.length) return
    const verb = permanent ? '彻底删除' : '移入回收站'
    const n = items.length
    const onCDrive = items.some((i) => isCDrive(i.path))
    const confirmText = `确定要将选中的 ${n} 项${verb}吗？${
      permanent ? '此操作不可恢复！' : '删除后可在系统回收站中还原。'
    }`
    // C 盘删除时首行警告标红加粗
    const content = onCDrive
      ? () =>
          h('div', { style: 'white-space: pre-line;' }, [
            h(
              'span',
              { style: 'color: var(--md-sys-color-error); font-weight: 700;' },
              CDRIVE_WARNING,
            ),
            `\n\n${confirmText}`,
          ])
      : confirmText

    /** 逐项执行删除，汇总成功/失败，最后刷新一次列表 */
    async function performDelete() {
      let ok = 0
      let fail = 0
      for (const it of items) {
        try {
          if (permanent) await apiPurge(it.path)
          else await apiTrash(it.path)
          ok++
          stopIfPlaying(it.path)
        } catch {
          fail++
        }
      }
      if (fail) message.error(`${verb}完成：成功 ${ok} 项，失败 ${fail} 项`)
      else message.success(`已${verb} ${ok} 项`)
      await fileStore.load(fileStore.currentPath)
    }

    dialog.warning({
      title: verb,
      content,
      positiveText: '确定',
      negativeText: '取消',
      onPositiveClick: async () => {
        // C 盘彻底删除：确认后再弹一次强确认（文案与确认按钮标红），二次确认才真正删除
        if (permanent && onCDrive) {
          dialog.warning({
            title: '再次确认',
            content: () =>
              h('div', { style: `color: ${PURGE_WARNING_COLOR};` }, [
                `您确定要${verb}这 ${n} 项吗？这真的`,
                h('b', { style: `color: ${PURGE_WARNING_COLOR};` }, '无法恢复'),
                '！',
              ]),
            positiveText: '确定删除',
            negativeText: '取消',
            positiveButtonProps: { color: PURGE_WARNING_COLOR },
            onPositiveClick: () => performDelete(),
          })
          return
        }
        await performDelete()
      },
    })
  }

  /** 批量菜单选择处理：items 来自当前选中集合 */
  function handleBatchSelect(key: string, items: FileItem[]) {
    switch (key) {
      case 'cut':
        copyItems(items, 'cut')
        break
      case 'copy':
        copyItems(items, 'copy')
        break
      case 'delete':
        requestDeleteMany(items, false)
        break
      case 'purge':
        requestDeleteMany(items, true)
        break
    }
  }

  return {
    openItem,
    enterFolder,
    openLocal,
    downloadFile,
    copyItem,
    copyItems,
    paste,
    create,
    rename,
    showProperties,
    showFolderProperties,
    contextMenuOptions,
    batchMenuOptions,
    handleMenuSelect,
    handleBatchSelect,
  }
}
