import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '@/api/client'
import { useUserStore } from '@/stores/useUserStore'
import { useBackendStore } from '@/stores/useBackendStore'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/components/auth/LoginPage.vue'),
    },
    {
      path: '/',
      name: 'browse',
      component: () => import('@/components/layout/AppLayout.vue'),
    },
    {
      path: '/preview/:fileId',
      name: 'preview',
      component: () => import('@/components/preview/PreviewPage.vue'),
    },
    {
      path: '/analyze',
      name: 'analyze',
      component: () => import('@/components/analyze/AnalyzePage.vue'),
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/components/settings/SettingsPage.vue'),
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

/**
 * 全局守卫：
 * - 无 token 一律跳转登录页（记录来源,登录后回跳）
 * - 已登录访问登录页则回到首页
 * - 首次进入时恢复会话（checkAuth 只执行一次）
 */
router.beforeEach(async (to) => {
  const userStore = useUserStore()
  const backendStore = useBackendStore()

  // 后端已确认不可用：一律放行，由全局后端离线页接管（避免误跳登录页 / 误清会话）
  if (!backendStore.online) return true

  // 首次进入先探测一次后端：已离线则直接放行，避免先闪一下登录页
  if (!backendStore.probed) {
    await backendStore.probe()
    if (!backendStore.online) return true
  }

  // 有 token 但尚未校验会话时,先恢复一次
  if (getToken() && !userStore.booted) {
    const ok = await userStore.checkAuth()
    if (!ok) {
      if (!backendStore.online) return true
      return { name: 'login', query: { redirect: to.fullPath } }
    }
  }

  if (to.name === 'login') {
    return getToken() ? { name: 'browse' } : true
  }
  if (!getToken()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
