<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useFileStore } from '@/stores/useFileStore'
import { formatSize } from '@/utils/format'

const router = useRouter()
const fileStore = useFileStore()

const disks = computed(() => fileStore.disks)

function go(path: string) {
  router.push({ path: '/', query: { path } })
}

function percent(d: { used: number; total: number }): number {
  if (!d.total) return 0
  return Math.min(100, Math.max(0, (d.used / d.total) * 100))
}
</script>

<template>
  <div class="part-home">
    <div class="part-head">
      <div class="part-title">本地磁盘</div>
      <div class="part-sub">共 {{ disks.length }} 个分区，选择以打开</div>
    </div>

    <div v-if="!disks.length" class="md-empty" style="padding: 80px 0">
      <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <path d="M6 12h.01M10 12h.01" />
        <path d="M15 12h4" />
      </svg>
      <div>
        <div style="font-size: 15px; font-weight: 600">未检测到可用分区</div>
        <div style="font-size: 13px; margin-top: 4px">请连接磁盘后稍候，将自动刷新</div>
      </div>
    </div>

    <div v-else class="part-grid">
      <div v-for="d in disks" :key="d.name" class="part-card" @click="go('/' + d.name)">
        <div class="part-top">
          <span class="drive-icon">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="2" />
              <path d="M12 3v7M12 14v7M3 12h7M14 12h7" />
            </svg>
          </span>
          <span class="part-name">{{ d.name }}</span>
        </div>

        <div class="part-meter">
          <div class="part-meter-head">
            <span>本地磁盘</span>
            <span>{{ d.total ? Math.round(percent(d)) + '%' : '—' }}</span>
          </div>
          <div class="part-meter-track">
            <i v-if="d.total" :style="{ width: percent(d) + '%' }" />
          </div>
        </div>

        <div class="part-stats">
          <template v-if="d.total">
            <span>已用 {{ formatSize(d.used) }}</span>
            <span>可用 {{ formatSize(d.free) }}</span>
            <span>共 {{ formatSize(d.total) }}</span>
          </template>
          <span v-else>正在读取容量信息…</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.part-home {
  padding: 4px 0 24px;
}

.part-head {
  padding: 6px 4px 14px;
}

.part-title {
  font-size: 20px;
  font-weight: 700;
}

.part-sub {
  margin-top: 4px;
  font-size: 13px;
  color: var(--md-sys-color-on-surface-variant);
}

.part-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}

.part-card {
  border-radius: var(--md-shape-card);
  border: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  padding: 16px;
  cursor: pointer;
  user-select: none;
  transition: transform 200ms var(--md-ease-standard),
    box-shadow 200ms var(--md-ease-standard),
    border-color 200ms var(--md-ease-standard);
}

.part-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
  border-color: var(--md-sys-color-primary);
}

.part-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.drive-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--md-sys-color-primary-container), var(--md-sys-color-tertiary-container));
  color: var(--md-sys-color-primary);
  flex-shrink: 0;
}

.part-name {
  font-size: 16px;
  font-weight: 700;
}

.part-meter-head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  margin-bottom: 6px;
}

.part-meter-track {
  height: 6px;
  border-radius: 3px;
  background: var(--md-sys-color-surface-container-highest);
  overflow: hidden;
}

.part-meter-track i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary));
}

.part-stats {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

@media (max-width: 767px) {
  .part-grid {
    grid-template-columns: 1fr;
  }
}
</style>
