<script setup lang="ts">
/** M3 风格按钮（圆角 20dp / 48dp 触摸目标） */
withDefaults(
  defineProps<{
    variant?: 'filled' | 'tonal' | 'outlined' | 'text'
    icon?: string
    disabled?: boolean
  }>(),
  { variant: 'filled', icon: '', disabled: false },
)

defineEmits<{ click: [e: MouseEvent] }>()
</script>

<template>
  <button class="m3-btn" :class="variant" :disabled="disabled" @click="$emit('click', $event)">
    <span v-if="icon" class="m3-icon">{{ icon }}</span>
    <span class="m3-label"><slot /></span>
  </button>
</template>

<style scoped>
.m3-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: var(--md-touch-target);
  min-width: 64px;
  padding: 0 24px;
  border-radius: var(--md-shape-button);
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: box-shadow 150ms var(--md-ease-standard),
    background-color 150ms var(--md-ease-standard),
    transform 150ms var(--md-ease-standard);
  border: none;
  user-select: none;
}

.m3-btn:hover {
  transform: translateY(-1px);
}

.m3-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none;
}

.filled {
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  box-shadow: 0 2px 8px rgba(103, 80, 164, 0.3);
}

.filled:hover {
  box-shadow: 0 6px 16px rgba(103, 80, 164, 0.4);
}

.tonal {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.outlined {
  background: transparent;
  color: var(--md-sys-color-primary);
  box-shadow: inset 0 0 0 1px var(--md-sys-color-outline);
}

.text {
  background: transparent;
  color: var(--md-sys-color-primary);
  min-width: auto;
  padding: 0 16px;
}
</style>
