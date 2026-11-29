<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { NModal, NInput, NButton, NSwitch, NDatePicker, useMessage } from 'naive-ui'
import { useFileDialogsStore } from '@/stores/useFileDialogsStore'
import { useFileStore } from '@/stores/useFileStore'
import { apiReadAttrs, apiWriteAttrs, apiRename } from '@/api/ops'
import type { FileAttrs } from '@/api/ops'
import { formatSize, isAudio, typeLabel, fileIcon, parentPath } from '@/utils/format'
import AudioMetaEditor from './AudioMetaEditor.vue'

const dialogs = useFileDialogsStore()
const fileStore = useFileStore()
const message = useMessage()

const show = computed(() => !!dialogs.propertiesItem)
const item = computed(() => dialogs.propertiesItem)
const isFolder = computed(() => item.value?.type === 'folder')
const isAudioFile = computed(() => !!item.value && !isFolder.value && isAudio(item.value.ext))
/** 空白区"属性"打开的是当前所在文件夹本身——就地重命名会破坏导航，故锁定名称 */
const isSelfFolder = computed(() =>
  !!item.value && item.value.type === 'folder' && item.value.path === fileStore.currentPath,
)

/* ---------- 常规属性 ---------- */
const name = ref('')
const readonly = ref(false)
const hidden = ref(false)
const createdMs = ref<number | null>(null)
const modifiedMs = ref<number | null>(null)
const attrs = ref<FileAttrs | null>(null)
const attrsError = ref('')
const loadingAttrs = ref(false)
const saving = ref(false)

const caps = computed(() => {
  const a = attrs.value?.caps
  return { readonly: true, hidden: true, createdAt: true, modifiedAt: true, ...(a || {}) }
})

async function loadAttrs() {
  if (!item.value) return
  loadingAttrs.value = true
  attrsError.value = ''
  try {
    const a = await apiReadAttrs(item.value.path)
    attrs.value = a
    createdMs.value = new Date(a.createdAt).getTime()
    modifiedMs.value = new Date(a.modifiedAt).getTime()
    readonly.value = a.readonly
    hidden.value = a.hidden
    name.value = item.value.name
  } catch (e) {
    attrs.value = null
    attrsError.value = e instanceof Error ? e.message : '读取属性失败'
    createdMs.value = null
    modifiedMs.value = item.value.mtime ? new Date(item.value.mtime).getTime() : null
    readonly.value = false
    hidden.value = false
    name.value = item.value.name
  } finally {
    loadingAttrs.value = false
  }
}

watch(show, (v) => {
  if (v) void loadAttrs()
})

/** NModal 关闭（X/Esc/遮罩）时同步关闭状态 */
function onShowChange(v: boolean) {
  if (!v) dialogs.closeProperties()
}

/* 保存常规属性（含重命名） */
async function saveGeneral() {
  const cur = item.value
  if (!cur || saving.value) return
  saving.value = true
  try {
    const newName = name.value.trim()
    // 1) 重命名
    if (newName && newName !== cur.name) {
      const r = await apiRename(cur.path, newName)
      cur.path = r.path
      cur.name = newName
    }
    // 2) 属性（只读/隐藏/创建时间/修改时间，仅发送变化的字段）
    const patch: Partial<FileAttrs> = {}
    const a = attrs.value
    if (a) {
      if (readonly.value !== a.readonly) patch.readonly = readonly.value
      if (hidden.value !== a.hidden) patch.hidden = hidden.value
      if (caps.value.createdAt && createdMs.value !== null && createdMs.value !== new Date(a.createdAt).getTime()) {
        patch.createdAt = new Date(createdMs.value).toISOString()
      }
      if (modifiedMs.value !== null && modifiedMs.value !== new Date(a.modifiedAt).getTime()) {
        patch.modifiedAt = new Date(modifiedMs.value).toISOString()
      }
    }
    if (Object.keys(patch).length) {
      const updated = await apiWriteAttrs(cur.path, patch)
      attrs.value = updated
      readonly.value = updated.readonly
      hidden.value = updated.hidden
      createdMs.value = new Date(updated.createdAt).getTime()
      modifiedMs.value = new Date(updated.modifiedAt).getTime()
    }
    message.success('属性已保存')
    await fileStore.load(fileStore.currentPath)
  } catch (e) {
    message.error(e instanceof Error ? e.message : '保存属性失败')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <NModal
    :show="show"
    preset="card"
    :title="item ? `「${item.name}」属性` : '属性'"
    style="width: min(720px, 94vw)"
    :mask-closable="false"
    @update:show="onShowChange"
  >
    <div v-if="item" class="props-body">
      <div class="props-row">
        <span class="props-icon">{{ fileIcon(item.ext, item.type) }}</span>
        <div class="props-title">
          <div class="props-name ellipsis">{{ item.name }}</div>
          <div class="props-path">{{ item.type === 'folder' ? '文件夹' : typeLabel(item.ext, item.type) }} · {{ formatSize(item.size) }}</div>
        </div>
      </div>

      <section class="props-section">
        <h4>常规</h4>
        <div class="form-grid">
          <div class="form-item span2">
            <label>名称</label>
            <NInput v-model:value="name" :disabled="saving || isSelfFolder" placeholder="输入新名称" />
            <p v-if="isSelfFolder" class="form-hint">正在查看当前所在文件夹，其名称无法在此修改，可返回上一级后右键「重命名」</p>
          </div>
          <div class="form-item span2">
            <label>位置</label>
            <div class="readonly-value" :title="item.path">{{ parentPath(item.path) }}</div>
          </div>
          <div class="form-item">
            <label>创建时间</label>
            <NDatePicker
              v-if="caps.createdAt"
              v-model:value="createdMs"
              type="datetime"
              :disabled="saving"
              style="width: 100%"
            />
            <div v-else class="readonly-value">{{ attrs?.createdAt ? new Date(attrs.createdAt).toLocaleString() : '不支持读取' }}</div>
          </div>
          <div class="form-item">
            <label>修改时间</label>
            <NDatePicker
              v-model:value="modifiedMs"
              type="datetime"
              :disabled="saving"
              style="width: 100%"
            />
          </div>
          <div class="form-item">
            <label class="switch-label">
              <NSwitch v-model:value="readonly" size="small" :disabled="saving" />
              <span>只读</span>
            </label>
          </div>
          <div class="form-item">
            <label class="switch-label">
              <NSwitch v-model:value="hidden" size="small" :disabled="!caps.hidden || saving" />
              <span>隐藏</span>
            </label>
          </div>
        </div>
        <p v-if="attrsError" class="form-hint warn">属性信息读取失败：{{ attrsError }}</p>
        <p v-if="!caps.hidden" class="form-hint">当前系统不支持修改「隐藏」属性</p>
        <p v-if="!caps.createdAt" class="form-hint">当前系统不支持修改「创建时间」</p>
      </section>

      <section v-if="isAudioFile" class="props-section audio-section">
        <h4>音乐信息（歌词 / 封面 / 歌手 / 作词 / 作曲 / 编曲等）</h4>
        <AudioMetaEditor :item="item" />
      </section>

      <div class="props-save">
        <NButton quaternary @click="dialogs.closeProperties()">关闭</NButton>
        <NButton type="primary" :loading="saving || loadingAttrs" @click="saveGeneral">
          保存
        </NButton>
      </div>
    </div>
  </NModal>
</template>

<style scoped>
.props-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.props-row {
  display: flex;
  gap: 12px;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
}

.props-icon {
  font-size: 34px;
}

.props-title {
  min-width: 0;
}

.props-name {
  font-size: 16px;
  font-weight: 700;
  max-width: 520px;
}

.props-path {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  margin-top: 2px;
}

.props-section {
  padding: 12px;
  border-radius: 14px;
  background: var(--md-sys-color-surface-container-low);
}

.props-section h4 {
  margin: 0 0 10px;
  font-size: 13px;
  color: var(--md-sys-color-primary);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 16px;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.form-item span2 {
  grid-column: span 2;
}

.form-item label {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.readonly-value {
  font-size: 13px;
  padding: 6px 10px;
  background: var(--md-sys-color-surface-container-high);
  border-radius: 8px;
  color: var(--md-sys-color-on-surface);
  word-break: break-all;
  min-height: 22px;
}

.switch-label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
}

.form-hint {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  margin: 8px 0 0;
}

.form-hint.warn {
  color: var(--md-sys-color-error);
}

.audio-section {
  padding-bottom: 4px;
}

.props-save {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
