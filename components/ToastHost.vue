<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

interface ToastItem {
  id: number
  text: string
}

const toasts = ref<ToastItem[]>([])
let seq = 0

function remove(id: number) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

function push(text: string) {
  const id = ++seq
  toasts.value.push({ id, text })
  window.setTimeout(() => remove(id), 4200)
}

/** 磁盘热插拔事件：detail = 新检测到的一组分区名 */
function onDisksChanged(e: Event) {
  const names = (e as CustomEvent<string[]>).detail ?? []
  names.forEach((name) => push(`检测到“${name}”！`))
}

/** 分区消失事件：detail = 被移除的一组分区名 */
function onDisksRemoved(e: Event) {
  const names = (e as CustomEvent<string[]>).detail ?? []
  names.forEach((name) => push(`“${name}”已被弹出`))
}

onMounted(() => {
  window.addEventListener('156file:disks-changed', onDisksChanged)
  window.addEventListener('156file:disks-removed', onDisksRemoved)
})
onUnmounted(() => {
  window.removeEventListener('156file:disks-changed', onDisksChanged)
  window.removeEventListener('156file:disks-removed', onDisksRemoved)
})
</script>

<template>
  <!-- 右上角 toast 提示（新分区检测等） -->
  <div class="toast-host" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast" role="status">
        <span class="toast-dot" />
        <span class="toast-text">{{ t.text }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  top: calc(var(--md-topbar-height) + 12px);
  right: 16px;
  z-index: 200;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 320px;
  padding: 10px 16px;
  border-radius: 14px;
  background: var(--md-sys-color-surface-container-high);
  border: 1px solid var(--md-sys-color-outline-variant);
  box-shadow: 0 6px 20px var(--md-sys-color-scrim);
  color: var(--md-sys-color-on-surface);
  font-size: 14px;
  pointer-events: auto;
}

.toast-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--md-sys-color-primary);
}

.toast-text {
  line-height: 1.4;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 220ms var(--md-ease-standard), transform 220ms var(--md-ease-standard);
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(24px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
