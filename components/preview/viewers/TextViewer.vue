<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FileItem } from '@/types'
import { getContentBytes } from '@/api/files'
import M3Select from '@/components/common/M3Select.vue'

const props = defineProps<{ item: FileItem }>()

/** 可选编码：label 需为 TextDecoder 支持的标准名称 */
const ENCODINGS = [
  { name: 'utf-8', label: 'UTF-8' },
  { name: 'gb18030', label: 'ANSI（GBK / 简体中文）' },
  { name: 'big5', label: 'Big5（繁体中文）' },
  { name: 'shift_jis', label: 'Shift-JIS（日文）' },
  { name: 'euc-kr', label: 'EUC-KR（韩文）' },
  { name: 'utf-16le', label: 'UTF-16 LE' },
  { name: 'utf-16be', label: 'UTF-16 BE' },
  { name: 'windows-1252', label: 'Western（Windows-1252 / Latin-1）' },
] as const

const rawBytes = ref<Uint8Array | null>(null)
const encoding = ref<string>('utf-8')

function decode(bytes: Uint8Array | null, enc: string): string {
  if (!bytes) return ''
  try {
    return new TextDecoder(enc).decode(bytes)
  } catch {
    return ''
  }
}

const raw = computed(() => decode(rawBytes.value, encoding.value))
const lines = computed(() => raw.value.split('\n'))

/** 大文件分片加载：首屏只渲染前后 N 行（策划文档 5.3） */
const PAD = 200
const headLines = computed(() => lines.value.slice(0, PAD))
const tailLines = computed(() => lines.value.slice(Math.max(PAD, lines.value.length - PAD)))
const truncated = computed(() => lines.value.length > PAD * 2)

const encodingLabel = computed(
  () => ENCODINGS.find((e) => e.name === encoding.value)?.label ?? encoding.value,
)

/** 下拉选项（统一样式，不使用原生 <select>） */
const encodingOptions = ENCODINGS.map((e) => ({ label: e.label, value: e.name as string }))

/** 依据 BOM 自动判断初始编码，否则默认 UTF-8 */
function detectBom(bytes: Uint8Array): string {
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le'
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be'
  }
  return 'utf-8'
}

const loading = ref(true)
watch(
  () => props.item.id,
  async () => {
    loading.value = true
    rawBytes.value = await getContentBytes(props.item.path)
    encoding.value = rawBytes.value ? detectBom(rawBytes.value) : 'utf-8'
    loading.value = false
  },
  { immediate: true },
)
</script>

<template>
  <div class="text-viewer" v-if="!loading">
    <div class="text-head">
      <span class="lang-badge">{{ item.ext || 'text' }}</span>
      <span class="enc-picker" title="文本编码">
        <span class="enc-caption">编码</span>
        <M3Select
          :model-value="encoding"
          :options="encodingOptions"
          size="small"
          aria-label="文本编码"
          @update:model-value="(v) => (encoding = String(v))"
        />
      </span>
      <span class="line-count">{{ lines.length }} 行 · {{ encodingLabel }}</span>
      <span class="enc-hint">如果显示异常，请尝试切换显示编码</span>
    </div>
    <div v-if="!rawBytes" class="read-fail">
      无法读取文件字节或文件过大。
    </div>
    <pre v-else class="text-pre">
      <template v-for="(line, i) in headLines" :key="i">
{{ line }}
      </template>
      <div v-if="truncated" class="truncate-note">
        … 文件较大，仅显示前后 {{ PAD }} 行 …
      </div>
      <template v-for="(line, i) in tailLines" :key="'t' + i">
{{ line }}
      </template>
    </pre>
  </div>
  <div v-else class="md-empty">正在加载文本…</div>
</template>

<style scoped>
.text-viewer {
  max-width: 900px;
  margin: 0 auto;
  padding: 24px;
}

.text-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 4px 12px;
  flex-wrap: wrap;
}

.lang-badge {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--md-sys-color-on-primary-container);
  background: var(--md-sys-color-primary-container);
  padding: 3px 12px;
  border-radius: 12px;
}

.enc-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.enc-caption {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.line-count {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.enc-hint {
  font-size: 12px;
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  padding: 3px 10px;
  border-radius: 10px;
}

.enc-hint::before {
  content: '💡 ';
}

.read-fail {
  padding: 40px 20px;
  text-align: center;
  color: var(--md-sys-color-error);
  font-size: 14px;
  border: 1px dashed var(--md-sys-color-outline-variant);
  border-radius: 16px;
}

.text-pre {
  margin: 0;
  padding: 20px;
  background: var(--md-sys-color-surface-container-low);
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 16px;
  font-family: var(--md-font-code);
  font-size: 13px;
  line-height: 1.7;
  overflow-x: auto;
  white-space: pre;
  color: var(--md-sys-color-on-surface);
}

.truncate-note {
  color: var(--md-sys-color-on-surface-variant);
  background: var(--md-sys-color-surface-container-high);
  border-radius: 8px;
  padding: 8px 12px;
  margin: 12px 0;
  font-family: var(--md-font-family);
  font-size: 12px;
}
</style>
