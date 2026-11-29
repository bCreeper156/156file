<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useFileStore } from '@/stores/useFileStore'
import { useUIStore } from '@/stores/useUIStore'
import { getSidebarData } from '@/api/files'
import type { DiskInfo } from '@/api/files'
import type { SidebarEntry } from '@/types'

const router = useRouter()
const fileStore = useFileStore()
const uiStore = useUIStore()

const quick = ref<SidebarEntry[]>([])
const favorites = ref<SidebarEntry[]>([])

onMounted(async () => {
  const data = await getSidebarData()
  quick.value = data.quick
  favorites.value = data.favorites
})

/** 某路径是否在当前导航树中展开（即当前路径以它为前缀） */
function isExpanded(path: string): boolean {
  if (uiStore.sidebarExpanded[path]) return true
  return fileStore.currentPath.startsWith(path + '/')
}

/** 某路径是否为当前选中路径 */
function isActive(path: string): boolean {
  return fileStore.currentPath === path
}

/** 点击侧栏条目：跳转；在平板/手机（抽屉态）下选中后自动收起 */
function go(entry: SidebarEntry) {
  if (window.innerWidth < 1024) uiStore.sidebarOpen = false
  router.push({ path: '/', query: { path: entry.path } })
}

function toggleExpanded(path: string, e: Event) {
  e.stopPropagation()
  uiStore.toggleDir(path)
}

/** 磁盘列表使用 store 单一数据源，实时轮询后新增分区会自动出现在此处 */
const disks = computed<DiskInfo[]>(() => fileStore.disks)

/** 当前所在分区的磁盘信息（无匹配则回退到第一块盘） */
const activeDisk = computed<DiskInfo | undefined>(() => {
  const match = disks.value.find((d) => fileStore.currentPath.startsWith(`/${d.name}`))
  return match ?? disks.value[0]
})

const driveEntry = (d: DiskInfo): SidebarEntry => ({
  id: `d-${d.name}`,
  label: d.name,
  path: `/${d.name}`,
  icon: '💾',
  type: 'drive',
})
</script>

<template>
  <!-- 桌面（>=1024）常驻侧栏；平板/手机（<1024）收成滑出抽屉 -->
  <aside class="sidebar-zone" :class="{ open: uiStore.sidebarOpen }">
    <div class="sidebar">
      <div class="sidebar-head">
        <button class="md-icon-btn head-toggle" title="收起菜单" @click="uiStore.toggleSidebar()">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
        </button>
        <span class="brand">156file</span>
      </div>

      <nav class="sidebar-nav">
        <div class="group-label">此电脑</div>
        <div v-for="d in disks" :key="d.name" class="nav-item" :class="{ active: isActive('/' + d.name) }" @click="go(driveEntry(d))">
          <span class="nav-icon">💾</span>
          <span class="nav-label ellipsis">{{ d.name }}</span>
          <span class="nav-free">{{ d.total ? Math.round(d.free / 1024 ** 3) : '?' }}G</span>
        </div>
        <div class="group-label">快速访问</div>
        <template v-for="entry in quick" :key="entry.id">
          <div class="nav-item" :class="{ active: isActive(entry.path) }" @click="go(entry)">
            <span class="nav-icon">{{ entry.icon }}</span>
            <span class="nav-label ellipsis">{{ entry.label }}</span>
          </div>
        </template>
        <div v-if="favorites.length" class="group-label">收藏</div>
        <template v-for="entry in favorites" :key="entry.id">
          <div class="nav-item" :class="{ active: isActive(entry.path) }" @click="go(entry)">
            <span class="nav-icon">⭐</span>
            <span class="nav-label ellipsis">{{ entry.label }}</span>
          </div>
        </template>
      </nav>

      <div class="sidebar-foot">
        <div class="disk-meter">
          <div class="disk-meter-head">
            <span>本地磁盘</span>
            <span v-if="activeDisk">{{ activeDisk.name }} · {{ Math.round((activeDisk.used / activeDisk.total) * 100) }}%</span>
            <span v-else>—</span>
          </div>
          <div class="disk-meter-track">
            <i v-if="activeDisk && activeDisk.total" :style="{ width: (activeDisk.used / activeDisk.total) * 100 + '%' }" />
          </div>
          <div class="disk-meter-sub" v-if="activeDisk">
            已用 {{ (activeDisk.used / 1024 ** 3).toFixed(0) }} GB · 剩余 {{ (activeDisk.free / 1024 ** 3).toFixed(0) }} GB
          </div>
          <div class="disk-meter-sub" v-else>正在读取磁盘信息…</div>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-zone {
  width: var(--md-sidebar-width);
  flex-shrink: 0;
  transition: margin-left 300ms var(--md-ease-standard);
}

.sidebar {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--md-sys-color-surface-container-low);
  border-right: 1px solid var(--md-sys-color-outline-variant);
}

.sidebar-head {
  height: var(--md-topbar-height);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
}

.brand {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.5px;
  background: linear-gradient(135deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.group-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--md-sys-color-on-surface-variant);
  padding: 12px 12px 6px;
  letter-spacing: 0.4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding: 0 12px;
  border-radius: 20px;
  cursor: pointer;
  color: var(--md-sys-color-on-surface-variant);
  transition: background-color 150ms var(--md-ease-standard);
  user-select: none;
}

.nav-item:hover {
  background: var(--md-sys-color-surface-container-high);
}

.nav-item.active {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  font-weight: 600;
}

.nav-icon {
  font-size: 16px;
  width: 22px;
  text-align: center;
}

.nav-label {
  flex: 1;
  font-size: 14px;
}

.nav-free {
  font-size: 12px;
  opacity: 0.7;
}

.sidebar-foot {
  padding: 12px;
  border-top: 1px solid var(--md-sys-color-outline-variant);
}

.disk-meter-head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
  margin-bottom: 6px;
}

.disk-meter-track {
  height: 6px;
  border-radius: 3px;
  background: var(--md-sys-color-surface-container-highest);
  overflow: hidden;
}

.disk-meter-track i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary));
}

.disk-meter-sub {
  margin-top: 6px;
  font-size: 11px;
  color: var(--md-sys-color-outline);
}

/* 桌面（>=1024）：侧栏常驻、不折叠，隐藏收起按钮 */
@media (min-width: 1024px) {
  .head-toggle {
    display: none;
  }
}

/* 平板 / 手机（<1024）：侧栏收成滑出抽屉，由顶栏汉堡切换 */
@media (max-width: 1023px) {
  .sidebar-zone {
    width: 0;
  }
  .sidebar-zone .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 40;
    width: var(--md-sidebar-width);
    transform: translateX(-100%);
    transition: transform 300ms var(--md-ease-standard);
    box-shadow: 4px 0 24px var(--md-sys-color-scrim);
  }
  .sidebar-zone.open .sidebar {
    transform: translateX(0);
  }
}
</style>
