<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FileItem } from '@/types'
import { getContent } from '@/api/files'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'

const props = defineProps<{ item: FileItem }>()

const langMap: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  rs: 'rust',
  go: 'go',
  c: 'c',
  cpp: 'cpp',
  json: 'json',
  css: 'css',
  html: 'xml',
  vue: 'xml',
  java: 'java',
  toml: 'ini',
  yaml: 'yaml',
  yml: 'yaml',
  sh: 'bash',
  bat: 'dos',
}

const code = ref('')
const lines = computed(() => code.value.split('\n'))

const highlighted = computed(() => {
  const lang = langMap[props.item.ext] ?? ''
  try {
    return lang
      ? hljs.highlight(code.value, { language: lang }).value
      : hljs.highlightAuto(code.value).value
  } catch {
    return code.value
  }
})

const loading = ref(true)
watch(
  () => props.item.id,
  async () => {
    loading.value = true
    code.value = await getContent(props.item.path, 4 * 1024 * 1024)
    loading.value = false
  },
  { immediate: true },
)
</script>

<template>
  <div class="code-viewer" v-if="!loading">
    <div class="code-head">
      <span class="lang-badge">{{ item.ext || 'text' }}</span>
      <span class="line-count">{{ lines.length }} 行</span>
    </div>
    <div class="code-body">
      <div class="line-nums" aria-hidden="true">
        <div v-for="(_, i) in lines" :key="i">{{ i + 1 }}</div>
      </div>
      <pre class="code-pre"><code v-html="highlighted" /></pre>
    </div>
  </div>
  <div v-else class="md-empty">正在加载代码…</div>
</template>

<style scoped>
.code-viewer {
  max-width: 1000px;
  margin: 0 auto;
  padding: 24px;
}

.code-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 4px 12px;
}

.lang-badge {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: var(--md-sys-color-on-primary-container);
  background: var(--md-sys-color-primary-container);
  padding: 3px 12px;
  border-radius: 12px;
}

.line-count {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.code-body {
  display: flex;
  background: #0d1117;
  border-radius: 16px;
  overflow: auto;
  max-height: calc(100vh - 220px);
}

.line-nums {
  flex-shrink: 0;
  padding: 16px 12px;
  text-align: right;
  color: #4b5563;
  font-family: var(--md-font-code);
  font-size: 13px;
  line-height: 1.6;
  user-select: none;
  border-right: 1px solid #1f2937;
}

.code-pre {
  margin: 0;
  padding: 16px;
  flex: 1;
  min-width: 0;
}

.code-pre :deep(code) {
  font-family: var(--md-font-code);
  font-size: 13px;
  line-height: 1.6;
  color: #e6e6e6;
  white-space: pre;
}
</style>
