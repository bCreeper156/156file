<script setup lang="ts">
/** M3 Chip 筛选组件 */
withDefaults(
  defineProps<{
    selected?: boolean
    closable?: boolean
    disabled?: boolean
  }>(),
  { selected: false, closable: false, disabled: false },
)

defineEmits<{ click: [e: MouseEvent]; close: [e: MouseEvent] }>()
</script>

<template>
  <button class="m3-chip" :class="{ selected }" :disabled="disabled" @click="$emit('click', $event)">
    <slot />
    <span v-if="closable" class="chip-close" @click.stop="$emit('close', $event)">×</span>
  </button>
</template>

<style scoped>
.m3-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 16px;
  border-radius: var(--md-shape-chip);
  border: 1px solid var(--md-sys-color-outline);
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: all 150ms var(--md-ease-standard);
}

.m3-chip:hover {
  background: var(--md-sys-color-surface-container-high);
}

.m3-chip.selected {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  border-color: transparent;
  font-weight: 600;
}

.m3-chip:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.chip-close {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 1;
}

.chip-close:hover {
  background: rgba(0, 0, 0, 0.12);
}
</style>
