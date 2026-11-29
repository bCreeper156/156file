import { defineStore } from 'pinia'
import { ref, watchEffect } from 'vue'
import type { ThemeMode, AccentColor } from '@/types'

export const useUIStore = defineStore('ui', () => {
  const sidebarOpen = ref(window.innerWidth >= 1024)
  const themeMode = ref<ThemeMode>(
    (localStorage.getItem('156file:theme') as ThemeMode) || 'system',
  )
  const colorAccent = ref<AccentColor>(
    (localStorage.getItem('156file:accent') as AccentColor) || 'purple',
  )

  /** 毛玻璃（玻璃质感）设置：仅保留开关；模糊固定 20px、面板不透明度固定 0（纯通透） */
  interface GlassSettings {
    on: boolean
  }
  function loadGlass(): GlassSettings {
    try {
      const raw = JSON.parse(localStorage.getItem('156file:glass') || '') as Partial<GlassSettings>
      return { on: !!raw.on }
    } catch {
      return { on: false }
    }
  }
  const glassEnabled = ref(loadGlass().on)
  const sidebarExpanded = ref<Record<string, boolean>>({
    '/C盘': true,
    '/C盘/Users': true,
    '/C盘/Users/Creeper': true,
  })

  /**
   * 背景图片：网页图片 URL 或本地上传转成的 dataURL，空串表示不使用（纯色背景）。
   * 页面级持久化于 localStorage，应用层处理（见 styles/background.css）。
   */
  const backgroundImage = ref('')
  function loadBackground() {
    try {
      backgroundImage.value = localStorage.getItem('156file:bg') || ''
    } catch {
      backgroundImage.value = ''
    }
  }
  loadBackground()

  const isDark = ref(false)

  /**
   * 同步浏览器 / PWA 的标题栏、状态栏配色（<meta name="theme-color">）。
   * 安装为 PWA 后窗口顶栏/状态栏会读该 meta 颜色，这里把它跟随当前
   * “颜色主题”（primary，随强调色与明暗实时变化），避免固定为单一紫色。
   * 需在 data-theme / data-accent 写好后执行（getComputedStyle 强制同步取最新值）。
   */
  function syncTitleBarColor() {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (!meta) return
    const val = getComputedStyle(document.documentElement)
      .getPropertyValue('--md-sys-color-primary')
      .trim()
    // primary 在 tokens/dark/accent 中均为 #rrggbb 形式，直接采用；异常则保留原值
    if (/^#[0-9a-fA-F]{3,8}$/.test(val)) meta.setAttribute('content', val)
  }

  function applyTheme() {
    const dark =
      themeMode.value === 'dark' ||
      (themeMode.value === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches)
    isDark.value = dark
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    syncTitleBarColor()
  }

  function applyAccent() {
    const el = document.documentElement
    if (colorAccent.value && colorAccent.value !== 'purple') {
      el.setAttribute('data-accent', colorAccent.value)
    } else {
      el.removeAttribute('data-accent')
    }
    localStorage.setItem('156file:accent', colorAccent.value)
    syncTitleBarColor()
  }

  watchEffect(() => {
    applyTheme()
    localStorage.setItem('156file:theme', themeMode.value)
  })

  watchEffect(() => {
    applyAccent()
  })

  /** 清除背景图片，恢复纯色背景 */
  function clearBackground() {
    backgroundImage.value = ''
    applyBackgroundNow()
  }

  /** 立即把当前背景同步渲染到 <html>（不等待异步 effect，确保点击即生效） */
  function applyBackgroundNow() {
    const el = document.documentElement
    if (backgroundImage.value) {
      el.setAttribute('data-bg', 'on')
      el.style.setProperty('--app-bg-image', `url("${backgroundImage.value}")`)
    } else {
      el.removeAttribute('data-bg')
      el.style.removeProperty('--app-bg-image')
    }
    // 大图 dataURL 可能超出 localStorage 配额；写失败仅提示、仍保留本次会话效果
    try {
      localStorage.setItem('156file:bg', backgroundImage.value)
    } catch {
      /* 忽略，仅本次会话生效 */
    }
  }

  /**
   * 设置背景图片（网页链接 / dataURL），赋值后立即渲染。
   * 相比直接改 ref，此动作在写入后同步更新 DOM，杜绝“点了没生效”。
   */
  function setBackgroundImage(value: string) {
    backgroundImage.value = value
    applyBackgroundNow()
  }

  // 启动即按已保存的背景渲染一次（不含则清除残留的 data-bg）
  applyBackgroundNow()

  function applyGlass() {
    const el = document.documentElement
    if (glassEnabled.value) {
      el.setAttribute('data-glass', 'on')
      // 模糊固定 20px、面板不透明度固定 0：仅透出壁纸并做背景模糊，不透出面板底色
      el.style.setProperty('--glass-blur', '20px')
      el.style.setProperty('--glass-alpha', '0%')
    } else {
      el.removeAttribute('data-glass')
      el.style.removeProperty('--glass-blur')
      el.style.removeProperty('--glass-alpha')
    }
    localStorage.setItem('156file:glass', JSON.stringify({ on: glassEnabled.value }))
  }

  watchEffect(() => {
    applyGlass()
  })

  // 监听系统主题变化
  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', () => applyTheme())

  function toggleSidebar() {
    sidebarOpen.value = !sidebarOpen.value
  }

  function toggleDir(path: string) {
    sidebarExpanded.value = {
      ...sidebarExpanded.value,
      [path]: !sidebarExpanded.value[path],
    }
  }

  return {
    sidebarOpen,
    themeMode,
    colorAccent,
    glassEnabled,
    backgroundImage,
    setBackgroundImage,
    clearBackground,
    sidebarExpanded,
    isDark,
    toggleSidebar,
    toggleDir,
  }
})
