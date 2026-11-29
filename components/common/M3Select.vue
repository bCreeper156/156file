<script setup lang="ts">
/**
 * M3 统一下拉框组件 —— 全项目所有下拉选择统一使用本组件，不使用浏览器原生 <select>。
 *
 * - 触发器 + Teleport 浮层（fixed 定位，不被父级 overflow 裁剪），样式全部由 M3 token 控制
 * - 支持 v-model、禁用项、small 尺寸、固定宽度
 * - 键盘：Enter/Space/↑/↓ 展开，↑/↓ 移动，Enter 选中，Esc 关闭；点击外部自动收起
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { SelectOption } from '@/types'

const props = withDefaults(
  defineProps<{
    modelValue: string | number | null
    options: SelectOption[]
    size?: 'small' | 'medium'
    /** 固定宽度（如 '160px'）；不传则按内容自适应 */
    width?: string
    placeholder?: string
    disabled?: boolean
    /** 无障碍名称 */
    ariaLabel?: string
  }>(),
  {
    size: 'medium',
    width: '',
    placeholder: '请选择',
    disabled: false,
    ariaLabel: '',
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>()

const open = ref(false)
const activeIndex = ref(-1)
const triggerRef = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const rootRef = ref<HTMLElement | null>(null)
/** 浮层定位样式（fixed 坐标系） */
const menuStyle = ref<Record<string, string>>({})

const selected = computed(() => props.options.find((o) => o.value === props.modelValue) ?? null)
const selectedLabel = computed(() => selected.value?.label ?? '')
const rootStyle = computed(() => (props.width ? { width: props.width } : undefined))

/* ---------- 定位 ---------- */

const GAP = 4

function updatePosition() {
  const el = triggerRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const style: Record<string, string> = {
    left: `${r.left}px`,
    minWidth: `${r.width}px`,
  }
  // 下方空间不足时向上展开
  const estHeight = Math.min(props.options.length * 36 + 12, 292)
  if (r.bottom + GAP + estHeight > window.innerHeight && r.top - GAP - estHeight > 0) {
    style.bottom = `${window.innerHeight - r.top + GAP}px`
  } else {
    style.top = `${r.bottom + GAP}px`
  }
  menuStyle.value = style
}

/* ---------- 开关 / 交互 ---------- */

function onDocPointerDown(e: PointerEvent) {
  const t = e.target as Node
  if (rootRef.value?.contains(t) || menuRef.value?.contains(t)) return
  close()
}

function onViewportChange(e?: Event) {
  if (!open.value) return
  // 浮层自身滚动无需重新定位
  const t = e?.target
  if (t instanceof Node && menuRef.value?.contains(t)) return
  updatePosition()
}

function onDocKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) {
    e.stopPropagation()
    close()
    triggerRef.value?.focus()
  }
}

function bindGlobal() {
  document.addEventListener('pointerdown', onDocPointerDown, true)
  document.addEventListener('keydown', onDocKeydown, true)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
}

function unbindGlobal() {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('keydown', onDocKeydown, true)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
}

async function openMenu() {
  if (props.disabled || !props.options.length) return
  open.value = true
  activeIndex.value = Math.max(
    0,
    props.options.findIndex((o) => o.value === props.modelValue && !o.disabled),
  )
  bindGlobal()
  await nextTick()
  updatePosition()
}

function close() {
  if (!open.value) return
  open.value = false
  activeIndex.value = -1
  unbindGlobal()
}

function toggle() {
  if (open.value) close()
  else void openMenu()
}

function pick(opt: SelectOption) {
  if (opt.disabled) return
  emit('update:modelValue', opt.value)
  close()
  triggerRef.value?.focus()
}

/** 鼠标悬停高亮（跳过禁用项），与键盘高亮共用 activeIndex */
function hoverOption(i: number, disabled?: boolean) {
  if (!disabled) activeIndex.value = i
}

/** 键盘上下移动（跳过禁用项，循环） */
function move(step: number) {
  const list = props.options
  if (!list.length) return
  let i = activeIndex.value
  for (let n = 0; n < list.length; n++) {
    i = (i + step + list.length) % list.length
    if (!list[i].disabled) break
  }
  activeIndex.value = i
  void nextTick(() => {
    menuRef.value?.querySelector<HTMLElement>('.option.active')?.scrollIntoView({ block: 'nearest' })
  })
}

function onTriggerKeydown(e: KeyboardEvent) {
  if (props.disabled) return
  switch (e.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      e.preventDefault()
      if (!open.value) {
        void openMenu()
      } else {
        move(e.key === 'ArrowDown' ? 1 : -1)
      }
      break
    case 'Enter':
    case ' ':
      e.preventDefault()
      if (!open.value) {
        void openMenu()
      } else if (props.options[activeIndex.value]) {
        pick(props.options[activeIndex.value])
      }
      break
    case 'Escape':
      if (open.value) {
        e.stopPropagation()
        close()
      }
      break
  }
}

onBeforeUnmount(unbindGlobal)

watch(
  () => props.disabled,
  (d) => {
    if (d) close()
  },
)
</script>

<template>
  <div ref="rootRef" class="m3-select" :class="size" :style="rootStyle">
    <button
      ref="triggerRef"
      type="button"
      class="trigger m3-select-trigger"
      :class="{ open, placeholder: !selectedLabel }"
      :disabled="disabled"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-label="ariaLabel || undefined"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <span class="value">{{ selectedLabel || placeholder }}</span>
      <svg class="arrow" width="16" height="16" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="menuRef"
        class="menu m3-select-menu"
        :class="size"
        :style="menuStyle"
        role="listbox"
      >
        <div
          v-for="(opt, i) in options"
          :key="opt.value"
          class="option"
          :class="{ on: opt.value === modelValue, active: i === activeIndex, disabled: opt.disabled }"
          role="option"
          :aria-selected="opt.value === modelValue"
          @mouseenter="hoverOption(i, opt.disabled)"
          @click="pick(opt)"
        >
          <span class="option-label">{{ opt.label }}</span>
          <svg v-if="opt.value === modelValue" class="check" width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.m3-select {
  position: relative;
  display: inline-block;
  vertical-align: middle;
  font-family: inherit;
}

.trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 84px;
  height: 40px;
  padding: 0 10px 0 12px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-shape-field);
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface);
  font-family: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: border-color 150ms var(--md-ease-standard), background-color 150ms var(--md-ease-standard);
}

.trigger:hover:not(:disabled) {
  background: var(--md-sys-color-surface-container-highest);
}

.trigger:focus-visible,
.trigger.open {
  outline: none;
  border-color: var(--md-sys-color-primary);
}

.trigger:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.trigger.placeholder .value {
  color: var(--md-sys-color-on-surface-variant);
}

.value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arrow {
  flex: none;
  color: var(--md-sys-color-on-surface-variant);
  transition: transform 180ms var(--md-ease-standard);
}

.trigger.open .arrow {
  transform: rotate(180deg);
}

/* small 尺寸：用于工具栏等紧凑场景 */
.small .trigger {
  height: 32px;
  padding: 0 6px 0 10px;
  font-size: 12px;
  border-radius: var(--md-shape-small);
}

.menu {
  position: fixed;
  z-index: 4000;
  max-height: 290px;
  overflow-y: auto;
  padding: 6px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 14px;
  background: var(--md-sys-color-surface-container-high);
  box-shadow: 0 8px 28px rgb(0 0 0 / 20%);
  animation: m3-select-in 120ms var(--md-ease-decelerate);
}

@keyframes m3-select-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  color: var(--md-sys-color-on-surface);
  font-size: 14px;
  white-space: nowrap;
  cursor: pointer;
}

.option.active:not(.disabled) {
  background: var(--md-sys-color-surface-container-highest);
}

.option.on {
  color: var(--md-sys-color-primary);
  font-weight: 600;
}

.option.disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.check {
  flex: none;
}

.menu.small {
  padding: 4px;
  border-radius: 12px;
}

.menu.small .option {
  min-height: 30px;
  padding: 0 10px;
  font-size: 12px;
  border-radius: 8px;
}

@media (prefers-reduced-motion: reduce) {
  .menu {
    animation: none;
  }
}
</style>
