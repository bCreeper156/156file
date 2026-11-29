import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler, setBackendDownHandler } from '@/api/client'
import { useUserStore } from '@/stores/useUserStore'
import { useBackendStore } from '@/stores/useBackendStore'

import './styles/tokens.css'
import './styles/dark.css'
import './styles/accent.css'
import './styles/global.css'
import './styles/background.css'
import './styles/glass.css'

// 禁用浏览器原生右键菜单（界面各区域使用自定义右键菜单，避免弹出原生菜单）
window.addEventListener('contextmenu', (e) => e.preventDefault())

// Ctrl/Cmd + K 打开全局搜索：捕获阶段拦截，禁用浏览器聚焦地址栏等原生行为
window.addEventListener(
  'keydown',
  (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      document.dispatchEvent(new CustomEvent('156file:open-search'))
    }
  },
  true,
)

const app = createApp(App)

app.use(createPinia())
app.use(router)

// 任意接口返回 401（token 缺失 / 过期）时,清除会话并回到登录页
setUnauthorizedHandler(() => {
  const userStore = useUserStore()
  userStore.clearSession()
  if (router.currentRoute.value.name !== 'login') {
    router.push({
      name: 'login',
      query: { redirect: router.currentRoute.value.fullPath },
    })
  }
})

// 请求层确认后端不可达（进程已退出 / 端口未监听）时,切换为全局错误界面
setBackendDownHandler(() => {
  useBackendStore().markOffline()
})

app.mount('#app')
