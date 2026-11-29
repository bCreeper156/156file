<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { NInput, NButton, NSpin, NAlert, useMessage } from 'naive-ui'
import type { FileItem } from '@/types'
import { isAudio } from '@/utils/format'
import { apiReadAudioMeta, apiWriteAudioMeta } from '@/api/ops'
import type { AudioMeta, AudioMetaFields } from '@/api/ops'
import { useFileStore } from '@/stores/useFileStore'

const props = defineProps<{ item: FileItem }>()
const message = useMessage()
const fileStore = useFileStore()

const isAudioFile = computed(() => props.item.type === 'file' && isAudio(props.item.ext))

const meta = ref<AudioMeta | null>(null)
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)

const fields = ref<AudioMetaFields>({
  title: '',
  artist: '',
  album: '',
  composer: '',
  lyricist: '',
  arranger: '',
  genre: '',
  year: '',
  comment: '',
  lyrics: '',
})

/* ---------- 封面 ---------- */
/** 当前已存在封面（读出来的原图） */
const originalCover = ref<{ mime: string; base64: string } | null>(null)
/** 用户新选择的封面 */
const pickedCover = ref<{ mime: string; base64: string } | null>(null)
/** keep=保留原封面 / set=替换 / remove=移除 */
const coverMode = ref<'keep' | 'set' | 'remove'>('keep')
const coverInput = ref<HTMLInputElement | null>(null)

function dataUrl(c: { mime: string; base64: string }): string {
  return `data:${c.mime};base64,${c.base64}`
}

const displayCoverSrc = computed(() => {
  if (coverMode.value === 'set' && pickedCover.value) return dataUrl(pickedCover.value)
  if (coverMode.value === 'remove') return ''
  return originalCover.value ? dataUrl(originalCover.value) : ''
})

const canEdit = computed(() => !!meta.value?.writable)

/* ---------- 加载 ---------- */
async function load() {
  if (!isAudioFile.value) {
    meta.value = null
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    const m = await apiReadAudioMeta(props.item.path)
    meta.value = m
    for (const k of Object.keys(fields.value) as (keyof AudioMetaFields)[]) {
      fields.value[k] = m.fields[k] ?? ''
    }
    originalCover.value = m.cover ? { ...m.cover } : null
    coverMode.value = 'keep'
    pickedCover.value = null
  } catch (e) {
    meta.value = null
    loadError.value = e instanceof Error ? e.message : '读取音频信息失败'
  } finally {
    loading.value = false
  }
}

function reset() {
  meta.value = null
  loadError.value = ''
  originalCover.value = null
  pickedCover.value = null
  coverMode.value = 'keep'
}

watch(() => props.item.path, load, { immediate: true })
watch(isAudioFile, (v) => {
  if (!v) reset()
})

/* ---------- 封面选择 ---------- */
function onPickCover(ev: Event) {
  const f = (ev.target as HTMLInputElement).files?.[0]
  if (!f) return
  const reader = new FileReader()
  reader.onload = () => {
    const url = String(reader.result || '')
    const idx = url.indexOf(',')
    const head = idx >= 0 ? url.slice(0, idx) : ''
    const b64 = idx >= 0 ? url.slice(idx + 1) : url
    const mime = f.type || /^data:([^;,]+)/.exec(head)?.[1] || 'image/jpeg'
    pickedCover.value = { mime, base64: b64 }
    coverMode.value = 'set'
  }
  reader.readAsDataURL(f)
  ;(ev.target as HTMLInputElement).value = ''
}

function removeCover() {
  pickedCover.value = null
  coverMode.value = 'remove'
}

function cancelCoverChanges() {
  pickedCover.value = null
  coverMode.value = originalCover.value ? 'keep' : 'keep'
}

/* ---------- 保存 ---------- */
async function save() {
  if (!meta.value || !canEdit.value || saving.value) return
  saving.value = true
  const cover =
    coverMode.value === 'set' && pickedCover.value
      ? { mode: 'set' as const, mime: pickedCover.value.mime, base64: pickedCover.value.base64 }
      : coverMode.value === 'remove'
        ? { mode: 'remove' as const }
        : { mode: 'keep' as const }
  try {
    await apiWriteAudioMeta(props.item.path, { ...fields.value }, cover)
    message.success('音乐信息已保存')
    await load()
    await fileStore.load(fileStore.currentPath)
  } catch (e) {
    message.error(e instanceof Error ? e.message : '保存失败')
  } finally {
    saving.value = false
  }
}

/* ---------- 字段配置 ---------- */
const SINGLE_FIELDS: { key: keyof AudioMetaFields; label: string; ph: string }[] = [
  { key: 'title', label: '歌名', ph: '歌曲标题' },
  { key: 'artist', label: '歌手', ph: '演唱者' },
  { key: 'album', label: '专辑', ph: '所属专辑' },
  { key: 'lyricist', label: '作词', ph: '作词人' },
  { key: 'composer', label: '作曲', ph: '作曲人' },
  { key: 'arranger', label: '编曲', ph: '编曲人' },
  { key: 'genre', label: '流派', ph: '如：流行 / Pop' },
  { key: 'year', label: '年份', ph: '如：2024' },
]
</script>

<template>
  <div class="audio-meta">
    <div v-if="!isAudioFile" class="audio-none">该文件不是音频，无可编辑的音乐信息。</div>

    <NSpin v-else :show="loading">
      <div v-if="loadError" class="meta-error">
        <NAlert type="warning" :show-icon="false">{{ loadError }}</NAlert>
      </div>

      <template v-else-if="meta">
        <div class="meta-head">
          <span class="meta-chip">{{ meta.container }}</span>
          <span v-if="canEdit" class="meta-tip">可直接编辑下方字段并保存到文件标签</span>
          <span v-else class="meta-tip warn">当前仅支持修改 MP3 / FLAC 标签，其它格式仅可查看</span>
        </div>

        <div class="meta-grid">
          <div v-for="f in SINGLE_FIELDS" :key="f.key" class="meta-field">
            <label>{{ f.label }}</label>
            <NInput
              v-model:value="fields[f.key]"
              :placeholder="f.ph"
              :disabled="!canEdit || saving"
              size="small"
            />
          </div>
        </div>

        <div class="meta-field">
          <label>备注</label>
          <NInput
            v-model:value="fields.comment"
            type="textarea"
            :rows="2"
            placeholder="备注 / 注释"
            :disabled="!canEdit || saving"
          />
        </div>

        <div class="meta-field">
          <label>歌词（支持 LRC / 纯文本，将嵌入文件）</label>
          <NInput
            v-model:value="fields.lyrics"
            type="textarea"
            :rows="5"
            placeholder="如：[00:12.00]第一句歌词…"
            :disabled="!canEdit || saving"
          />
        </div>

        <!-- 封面 -->
        <div class="meta-field">
          <label>封面</label>
          <div class="cover-row">
            <div class="cover-preview">
              <img v-if="displayCoverSrc" :src="displayCoverSrc" alt="封面" />
              <span v-else>无封面</span>
            </div>
            <div class="cover-actions">
              <input
                ref="coverInput"
                type="file"
                accept="image/*"
                style="display: none"
                @change="onPickCover"
              />
              <NButton
                size="small"
                :disabled="!canEdit || saving"
                @click="coverInput?.click()"
              >
                选择图片
              </NButton>
              <NButton
                size="small"
                :disabled="!canEdit || saving || coverMode === 'remove'"
                @click="removeCover"
              >
                移除封面
              </NButton>
              <NButton
                v-if="coverMode !== 'keep'"
                size="small"
                quaternary
                :disabled="saving"
                @click="cancelCoverChanges"
              >
                撤销
              </NButton>
            </div>
          </div>
        </div>

        <div class="meta-save">
          <NButton type="primary" :loading="saving" :disabled="!canEdit" @click="save">
            保存音乐信息
          </NButton>
        </div>
      </template>
    </NSpin>
  </div>
</template>

<style scoped>
.audio-none,
.meta-error {
  padding: 8px 0;
}

.audio-meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.meta-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.meta-chip {
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 10px;
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  font-weight: 600;
}

.meta-tip {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.meta-tip.warn {
  color: var(--md-sys-color-error);
}

.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 14px;
}

.meta-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 6px;
}

.meta-field label {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.cover-row {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}

.cover-preview {
  width: 116px;
  height: 116px;
  border-radius: 12px;
  border: 1px dashed var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 12px;
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 6px;
}

.meta-save {
  display: flex;
  justify-content: flex-end;
  margin-top: 6px;
}
</style>
