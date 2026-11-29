<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useFileStore } from '@/stores/useFileStore'
import { useUIStore } from '@/stores/useUIStore'
import { useSearchStore } from '@/stores/useSearchStore'
import { useUserStore } from '@/stores/useUserStore'
import { pathSegments } from '@/utils/format'
import Breadcrumb from './Breadcrumb.vue'
import { NDropdown } from 'naive-ui'
import type { DropdownOption } from 'naive-ui'

const router = useRouter()
const fileStore = useFileStore()
const uiStore = useUIStore()
const searchStore = useSearchStore()
const userStore = useUserStore()

const userOptions: DropdownOption[] = [
  { label: '设置', key: 'settings' },
  { label: '大文件分析', key: 'analyze' },
  { type: 'divider', key: 'd1' },
  { label: '退出登录', key: 'logout' },
]

async function onUserSelect(key: string) {
  if (key === 'settings') router.push('/settings')
  else if (key === 'analyze') router.push('/analyze')
  else if (key === 'logout') {
    await userStore.logout()
    router.push({ name: 'login' })
  }
}

function openSearch() {
  searchStore.openOverlay()
}

const themeTitles: Record<string, string> = {
  system: '主题：跟随系统',
  light: '主题：浅色',
  dark: '主题：深色',
}
const themeTitle = computed(() => themeTitles[uiStore.themeMode] || uiStore.themeMode)

const segments = computed(() => pathSegments(fileStore.currentPath))
</script>

<template>
  <header class="topbar">
    <!-- 汉堡（平板/手机显示） -->
    <button class="md-icon-btn hamburger" title="菜单" @click="uiStore.toggleSidebar()">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
    </button>

    <!-- 路径面包屑 -->
    <Breadcrumb :segments="segments" />

    <!-- 搜索触发框 -->
    <button class="search-trigger" @click="openSearch">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <span>搜索文件或内容…</span>
      <kbd>Ctrl K</kbd>
    </button>

    <div class="topbar-right">
      <button
        class="md-icon-btn theme-btn"
        :title="themeTitle"
        @click="
          uiStore.themeMode =
            uiStore.themeMode === 'system' ? 'light' : uiStore.themeMode === 'light' ? 'dark' : 'system'
        "
      >
        <!-- 跟随系统 → 台式电脑 -->
        <svg v-if="uiStore.themeMode === 'system'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
        <!-- 深色 → 月亮 -->
        <svg v-else-if="uiStore.themeMode === 'dark'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        </svg>
        <!-- 浅色 → 太阳 -->
        <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      </button>

      <NDropdown :options="userOptions" trigger="click" @select="onUserSelect">
        <button
          class="avatar"
          :class="{ has: userStore.hasAvatar }"
          :style="userStore.hasAvatar ? undefined : { background: userStore.avatarColor }"
        >
          <img
            v-if="userStore.hasAvatar"
            class="avatar-img"
            :src="userStore.avatarUrl"
            alt="头像"
            @error="userStore.markAvatarBroken()"
          />
          <span v-else>{{ userStore.displayName.slice(0, 1).toUpperCase() }}</span>
        </button>
      </NDropdown>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  height: var(--md-topbar-height);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface);
  position: relative;
  z-index: 10;
}

.hamburger {
  display: none;
}

.search-trigger {
  flex: 0 1 360px;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 12px;
  border-radius: 20px;
  border: 1px solid var(--md-sys-color-outline);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface-variant);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 150ms var(--md-ease-standard), background-color 150ms var(--md-ease-standard);
}

.search-trigger:hover {
  border-color: var(--md-sys-color-on-surface);
  background: var(--md-sys-color-surface-container);
}

.search-trigger span {
  flex: 1;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-trigger kbd {
  font-family: var(--md-font-code);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 6px;
  border: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface-variant);
}

.topbar-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 4px;
}

.avatar {
  width: 36px;
  height: 36px;
  flex: none; /* 禁止被 topbar 弹性布局横向压缩，否则会变椭圆 */
  aspect-ratio: 1 / 1;
  border-radius: 999px; /* 配合正方形盒子保证恒为正圆 */
  border: none;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: transform 150ms var(--md-ease-standard), box-shadow 150ms var(--md-ease-standard);
}

.avatar:hover {
  transform: scale(1.08);
  box-shadow: 0 4px 12px var(--md-sys-color-scrim);
}

/* 已设头像：图片完全接管按钮，不再以彩色默认底衬托（避免透出圆边） */
.avatar.has {
  background: transparent !important;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

@media (max-width: 1023px) {
  .hamburger {
    display: inline-flex;
  }
}

@media (max-width: 767px) {
  .search-trigger {
    flex: 1;
  }
  .search-trigger kbd {
    display: none;
  }
}
</style>
