/**
 * 文件右键菜单对应的对话框全局状态：
 *   - 重命名
 *   - 属性（含音乐元数据编辑）
 * 由 AppLayout 内的 <FileDialogsHost> 统一渲染。
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { FileItem } from '@/types'

export const useFileDialogsStore = defineStore('fileDialogs', () => {
  const renameItem = ref<FileItem | null>(null)
  const propertiesItem = ref<FileItem | null>(null)
  /** 新建入口：在 dir 中创建 kind（folder | file） */
  const createState = ref<{ dir: string; kind: 'folder' | 'file' } | null>(null)

  function openRename(item: FileItem) {
    renameItem.value = { ...item }
  }

  function closeRename() {
    renameItem.value = null
  }

  function openProperties(item: FileItem) {
    propertiesItem.value = { ...item }
  }

  function closeProperties() {
    propertiesItem.value = null
  }

  function openCreate(dir: string, kind: 'folder' | 'file') {
    createState.value = { dir, kind }
  }

  function closeCreate() {
    createState.value = null
  }

  return {
    renameItem,
    propertiesItem,
    createState,
    openRename,
    closeRename,
    openProperties,
    closeProperties,
    openCreate,
    closeCreate,
  }
})
