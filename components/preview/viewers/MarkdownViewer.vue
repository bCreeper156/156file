<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FileItem } from '@/types'
import { getContent } from '@/api/files'
import { marked } from 'marked'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'

const props = defineProps<{ item: FileItem }>()

const renderer = new marked.Renderer()
renderer.code = ({ text, lang }) => {
  const language = lang && hljs.getLanguage(lang) ? lang : ''
  const highlighted = language
    ? hljs.highlight(text, { language }).value
    : hljs.highlightAuto(text).value
  return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`
}
marked.setOptions({
  gfm: true,
  breaks: true,
  renderer,
})

const raw = ref('')
const html = computed(() => marked.parse(raw.value || '') as string)
const loading = ref(true)

watch(
  () => props.item.id,
  async () => {
    loading.value = true
    raw.value = await getContent(props.item.path)
    loading.value = false
  },
  { immediate: true },
)
</script>

<template>
  <div class="md-viewer" v-if="!loading">
    <article class="md-content" v-html="html" />
  </div>
  <div v-else class="md-empty">正在加载 Markdown…</div>
</template>

<style scoped>
.md-viewer {
  display: flex;
  max-width: 860px;
  margin: 0 auto;
  padding: 32px 24px;
}

.md-content {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  line-height: 1.75;
  color: var(--md-sys-color-on-surface);
}

.md-content :deep(h1),
.md-content :deep(h2),
.md-content :deep(h3) {
  scroll-margin-top: 24px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  padding-bottom: 8px;
  margin-top: 28px;
}

.md-content :deep(h1) {
  font-size: 26px;
}

.md-content :deep(h2) {
  font-size: 21px;
}

.md-content :deep(h3) {
  font-size: 18px;
}

.md-content :deep(code) {
  font-family: var(--md-font-code);
  font-size: 13px;
  background: var(--md-sys-color-surface-container-high);
  padding: 2px 6px;
  border-radius: 6px;
}

.md-content :deep(pre) {
  background: #0d1117;
  border-radius: 16px;
  padding: 16px;
  overflow-x: auto;
}

.md-content :deep(pre code) {
  background: transparent;
  padding: 0;
}

.md-content :deep(blockquote) {
  margin: 16px 0;
  padding: 4px 16px;
  border-left: 4px solid var(--md-sys-color-primary);
  background: var(--md-sys-color-primary-container);
  border-radius: 0 12px 12px 0;
  color: var(--md-sys-color-on-primary-container);
}

.md-content :deep(table) {
  border-collapse: collapse;
  margin: 16px 0;
  width: 100%;
}

.md-content :deep(th),
.md-content :deep(td) {
  border: 1px solid var(--md-sys-color-outline-variant);
  padding: 8px 14px;
  text-align: left;
}

.md-content :deep(th) {
  background: var(--md-sys-color-surface-container-high);
}

.md-content :deep(a) {
  color: var(--md-sys-color-primary);
}

.md-content :deep(ul),
.md-content :deep(ol) {
  padding-left: 24px;
}

.md-content :deep(hr) {
  border: none;
  border-top: 1px solid var(--md-sys-color-outline-variant);
  margin: 24px 0;
}

@media (max-width: 767px) {
  .md-viewer {
    flex-direction: column;
    padding: 16px;
  }
}
</style>
