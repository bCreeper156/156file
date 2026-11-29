<script setup lang="ts">
/**
 * 后端离线错误页
 * 检测到本地服务（server/index.mjs · 127.0.0.1:8787）不可达时，由 App.vue 全屏覆盖显示；
 * 服务恢复后自动隐藏并回到原页面，无需手动刷新。
 */
import { ref } from 'vue'
import { useBackendStore } from '@/stores/useBackendStore'

const backend = useBackendStore()
const retrying = ref(false)

async function onRetry() {
  if (retrying.value) return
  retrying.value = true
  try {
    await backend.retry()
  } finally {
    retrying.value = false
  }
}
</script>

<template>
  <div class="backend-error" role="alertdialog" aria-modal="true" aria-live="assertive">
    <div class="card">
      <div class="badge">!</div>
      <h1>后端服务已关闭</h1>
      <p class="desc">请重新开启后端后使用！</p>

      <div class="tip">
        <p>在项目根目录执行以下命令启动本地服务（默认端口 8787）：</p>
        <code>npm run dev</code>
      </div>

      <p class="auto">
        <span class="dot" :class="{ busy: retrying }" />
        {{ retrying ? '正在检测后端服务…' : '正在自动检测后端服务，恢复后将自动回到当前页面' }}
      </p>

      <button class="btn" type="button" :disabled="retrying" @click="onRetry">
        {{ retrying ? '检测中…' : '立即重新检测' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.backend-error {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(1200px 600px at 15% 0%, var(--md-sys-color-error-container), transparent 60%),
    radial-gradient(1000px 500px at 100% 100%, var(--md-sys-color-secondary-container), transparent 55%),
    var(--md-sys-color-surface);
}

.card {
  width: min(420px, calc(100vw - 48px));
  padding: 36px 32px 28px;
  text-align: center;
  border-radius: var(--md-shape-card);
  background: var(--md-sys-color-surface-container-lowest);
  box-shadow: 0 8px 30px rgb(0 0 0 / 14%);
}

.badge {
  width: 56px;
  height: 56px;
  margin: 0 auto 16px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--md-sys-color-error-container);
  color: var(--md-sys-color-error);
  font-size: 26px;
  font-weight: 700;
}

h1 {
  margin: 0;
  font-size: 20px;
  color: var(--md-sys-color-on-surface);
}

.desc {
  margin: 8px 0 20px;
  font-size: 14px;
  color: var(--md-sys-color-on-surface-variant);
}

.tip {
  padding: 14px 16px;
  border-radius: var(--md-shape-field);
  background: var(--md-sys-color-surface-container);
  text-align: left;
}
.tip p {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}
.tip code {
  display: block;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--md-sys-color-surface-container-highest);
  color: var(--md-sys-color-on-surface);
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-size: 13px;
  user-select: all;
}

.auto {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 18px 0 0;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--md-sys-color-error);
  animation: pulse 1.4s ease-in-out infinite;
}
.dot.busy {
  background: var(--md-sys-color-primary);
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}

.btn {
  width: 100%;
  height: 48px;
  margin-top: 16px;
  border: none;
  border-radius: var(--md-shape-button);
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-size: 15px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: filter 160ms var(--md-ease-standard), opacity 160ms var(--md-ease-standard);
}
.btn:hover {
  filter: brightness(1.06);
}
.btn:disabled {
  opacity: 0.6;
  cursor: default;
}

@media (prefers-reduced-motion: reduce) {
  .dot {
    animation: none;
  }
}
</style>
