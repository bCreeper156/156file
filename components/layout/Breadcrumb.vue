<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getChildFolders } from '@/api/files'
import { NDropdown } from 'naive-ui'
import type { DropdownOption } from 'naive-ui'

const props = defineProps<{
  segments: { label: string; path: string }[]
}>()

const router = useRouter()
const optionsMap = ref<Record<string, DropdownOption[]>>({})

function go(path: string) {
  router.push({ path: '/', query: { path } })
}

/** 悬停时异步加载同级目录（真实数据） */
async function loadChildren(path: string, show: boolean) {
  if (!show || optionsMap.value[path]) return
  const opts = (await getChildFolders(path)).map((c) => ({
    label: c.label,
    key: c.path,
  }))
  optionsMap.value = { ...optionsMap.value, [path]: opts }
}

function onSelect(key: string) {
  go(key)
}
</script>

<template>
  <nav class="breadcrumb" aria-label="路径导航">
    <span
      class="crumb-root"
      :class="{ current: segments.length === 0 }"
      @click="go('/')"
    >
      全部文件
    </span>
    <template v-for="(seg, i) in segments" :key="seg.path">
      <span class="crumb-sep">/</span>
      <NDropdown
        v-if="i < segments.length - 1"
        :options="optionsMap[seg.path] ?? []"
        trigger="hover"
        @update:show="(s: boolean) => loadChildren(seg.path, s)"
        @select="onSelect"
      >
        <span
          class="crumb"
          :class="{ current: i === segments.length - 1 }"
          @click="go(seg.path)"
        >
          {{ seg.label }}
        </span>
      </NDropdown>
      <span v-else class="crumb current">{{ seg.label }}</span>
    </template>
  </nav>
</template>

<style scoped>
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  overflow: hidden;
  flex: 1;
  padding: 0 4px;
}

.crumb-root,
.crumb {
  font-size: 14px;
  padding: 6px 10px;
  border-radius: 16px;
  cursor: pointer;
  color: var(--md-sys-color-on-surface-variant);
  white-space: nowrap;
  transition: background-color 150ms var(--md-ease-standard);
  flex-shrink: 0;
}

.crumb-root:hover,
.crumb:hover {
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface);
}

.crumb.current {
  color: var(--md-sys-color-on-surface);
  font-weight: 600;
}

.crumb-sep {
  color: var(--md-sys-color-outline);
  flex-shrink: 0;
}
</style>
