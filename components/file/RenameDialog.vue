<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { NModal, NInput, NButton, useMessage } from 'naive-ui'
import { useFileDialogsStore } from '@/stores/useFileDialogsStore'
import { useFileStore } from '@/stores/useFileStore'
import { apiRename } from '@/api/ops'
import { splitFileName } from '@/utils/format'

const dialogs = useFileDialogsStore()
const fileStore = useFileStore()
const message = useMessage()

const show = computed(() => !!dialogs.renameItem)
const item = computed(() => dialogs.renameItem)

const baseName = ref('')
const ext = ref('')
const saving = ref(false)

function focusInput() {
  const el = document.querySelector<HTMLInputElement>('.rename-form .n-input__input-el')
  if (el) {
    el.focus()
    el.select()
  }
}

watch(show, async (v) => {
  if (v && item.value) {
    const sp = splitFileName(item.value.name, item.value.type === 'folder')
    baseName.value = sp.base
    ext.value = sp.ext
    await nextTick()
    setTimeout(focusInput, 30)
  }
})

const newName = computed(() => {
  if (!item.value) return ''
  const base = baseName.value.trim()
  if (item.value.type === 'folder') return base
  return base + (base && ext.value ? '.' + ext.value : ext.value)
})

async function save() {
  if (!item.value || saving.value) return
  const name = newName.value
  if (!name) {
    message.warning('文件名不能为空')
    return
  }
  if (name === item.value.name) {
    dialogs.closeRename()
    return
  }
  saving.value = true
  try {
    await apiRename(item.value.path, name)
    message.success(`已重命名为「${name}」`)
    dialogs.closeRename()
    await fileStore.load(fileStore.currentPath)
  } catch (e) {
    message.error(e instanceof Error ? e.message : '重命名失败')
  } finally {
    saving.value = false
  }
}

/** NModal 关闭（X/Esc/遮罩）时同步关闭状态 */
function onShowChange(v: boolean) {
  if (!v) dialogs.closeRename()
}
</script>

<template>
  <NModal
    :show="show"
    preset="card"
    :title="item?.type === 'folder' ? '重命名文件夹' : '重命名文件'"
    style="width: min(440px, 92vw)"
    :mask-closable="false"
    @update:show="onShowChange"
  >
    <div class="rename-form">
      <NInput
        v-model:value="baseName"
        :status="!baseName.trim() ? 'warning' : undefined"
        placeholder="输入新名称"
        :disabled="saving"
        @keydown.enter="save"
      />
      <div class="rename-tip">
        <template v-if="item?.type === 'folder'">新名称：<code>{{ newName }}</code></template>
        <template v-else>
          文件主体 <code>{{ newName }}</code> · 扩展名 <code>.{{ ext }}</code> 保持不变
        </template>
      </div>
    </div>
    <template #footer>
      <div class="rename-actions">
        <NButton quaternary @click="dialogs.closeRename()">取消</NButton>
        <NButton type="primary" :loading="saving" @click="save">确定</NButton>
      </div>
    </template>
  </NModal>
</template>

<style scoped>
.rename-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.rename-tip {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  word-break: break-all;
}

.rename-tip code {
  background: var(--md-sys-color-surface-container-high);
  padding: 1px 6px;
  border-radius: 6px;
}

.rename-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
