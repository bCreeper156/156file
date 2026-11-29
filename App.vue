<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import type { GlobalThemeOverrides } from 'naive-ui'
import { NConfigProvider, NMessageProvider, NDialogProvider, zhCN, dateZhCN } from 'naive-ui'
import { createM3Overrides } from './theme'
import { useUIStore } from './stores/useUIStore'
import { useUserStore } from './stores/useUserStore'
import { useBackendStore } from './stores/useBackendStore'
import ToastHost from './components/ToastHost.vue'
import BackendOfflinePage from './components/common/BackendOfflinePage.vue'

const uiStore = useUIStore()
const userStore = useUserStore()
const backendStore = useBackendStore()

/** naive 组件主色随强调色/明暗联动（需真实 hex，见 theme.ts 说明） */
const themeOverrides = computed<GlobalThemeOverrides>(
  () => createM3Overrides(uiStore.isDark, uiStore.colorAccent),
)

// 启动后端心跳探测：不可达时全屏显示 BackendOfflinePage
onMounted(() => backendStore.start())
onUnmounted(() => backendStore.stop())

// 后端恢复：若会话已建立但用户信息缺失（离线期间校验失败），补齐一次
watch(
  () => backendStore.online,
  (online) => {
    if (online && userStore.isAuthed && !userStore.user) void userStore.checkAuth()
  },
)
</script>

<template>
  <NConfigProvider
    :theme-overrides="themeOverrides"
    :locale="zhCN"
    :date-locale="dateZhCN"
    :inline-theme-disabled="false"
  >
    <NMessageProvider placement="top">
      <NDialogProvider>
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" :key="uiStore.themeMode" />
          </Transition>
        </RouterView>
        <ToastHost />
        <!-- 后端不可达：全屏错误页，服务恢复后自动隐藏 -->
        <BackendOfflinePage v-if="!backendStore.online" />
      </NDialogProvider>
    </NMessageProvider>
  </NConfigProvider>
</template>
