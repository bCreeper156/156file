<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { NModal, NInput, NButton, useMessage } from 'naive-ui'
import { useFileDialogsStore } from '@/stores/useFileDialogsStore'
import { useFileStore } from '@/stores/useFileStore'
import { apiCreateEntry } from '@/api/ops'

const dialogs = useFileDialogsStore()
const fileStore = useFileStore()
const message = useMessage()

const show = computed(() => !!dialogs.createState)
const state = computed(() => dialogs.createState)
const title = computed(() => (state.value?.kind === 'folder' ? '新建文件夹' : '新建文本文件'))

const name = ref('')
const saving = ref(false)

function focusInput() {
  const el = document.querySelector<HTMLInputElement>('.create-form .n-input__input-el')
  if (el) {
    el.focus()
    el.select()
  }
}

/** 在当前目录下生成不重名的默认名：新建文件夹 / 新建文件夹 (2)…、新建文本文档.txt / (2)… */
function defaultName(kind: 'folder' | 'file'): string {
  const raw = kind === 'folder' ? '新建文件夹' : '新建文本文档.txt'
  const existed = (c: string) => fileStore.files.some((f) => f.name === c)
  if (!existed(raw)) return raw
  const dot = raw.lastIndexOf('.')
  const base = kind === 'folder' ? raw : raw.slice(0, dot)
  const ext = kind === 'folder' ? '' : raw.slice(dot)
  let i = 2
  while (existed(`${base} (${i})${ext}`)) i++
  return `${base} (${i})${ext}`
}

watch(show, async (v) => {
  if (v && state.value) {
    name.value = defaultName(state.value.kind)
    await nextTick()
    setTimeout(focusInput, 30)
  }
})

async function save() {
  const st = state.value
  if (!st || saving.value) return
  const nm = name.value.trim()
  if (!nm) {
    message.warning('名称不能为空')
    return
  }
  if (/[\\/:*?"<>|\u0000-\u001f]/.test(nm)) {
    message.warning('名称包含非法字符 \\ / : * ? " < > |')
    return
  }
  saving.value = true
  try {
    await apiCreateEntry(st.dir, nm, st.kind)
    message.success(`已创建${st.kind === 'folder' ? '文件夹' : '文件'}「${nm}」`)
    dialogs.closeCreate()
    if (fileStore.currentPath === st.dir) await fileStore.load(st.dir)
  } catch (e) {
    message.error(e instanceof Error ? e.message : '创建失败')
  } finally {
    saving.value = false
  }
}

function onShowChange(v: boolean) {
  if (!v) dialogs.closeCreate()
}
</script>

<template>
  <NModal
    :show="show"
    preset="card"
    :title="title"
    style="width: min(440px, 92vw)"
    :mask-closable="false"
    @update:show="onShowChange"
  >
    <div class="create-form">
      <NInput
        v-model:value="name"
        :disabled="saving"
        :placeholder="state?.kind === 'folder' ? '输入文件夹名称' : '输入文件名'"
        @keydown.enter="save"
      />
      <div class="create-tip">
        创建位置：<code>{{ state?.dir }}</code>
      </div>
    </div>
    <template #footer>
      <div class="create-actions">
        <NButton quaternary @click="dialogs.closeCreate()">取消</NButton>
        <NButton type="primary" :loading="saving" @click="save">创建</NButton>
      </div>
    </template>
  </NModal>
</template>

<style scoped>
.create-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.create-tip {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  word-break: break-all;
}

.create-tip code {
  background: var(--md-sys-color-surface-container-high);
  padding: 1px 6px;
  border-radius: 6px;
}

.create-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
