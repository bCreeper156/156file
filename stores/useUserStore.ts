/**
 * 用户状态：登录 / 登出 / 登录态校验 / 修改密码。
 * token 持久化于 localStorage（见 client.ts）,刷新页面后通过 checkAuth() 恢复会话。
 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  apiChangePassword,
  apiLogin,
  apiLogout,
  apiMe,
  type UserInfo,
} from '@/api/auth'
import { ApiError, getToken, setToken } from '@/api/client'
import { usePlayerStore } from '@/stores/usePlayerStore'

/** 头像底色：由用户名确定性映射,同一用户颜色稳定 */
const AVATAR_COLORS = [
  '#6750A4',
  '#00696D',
  '#8B5000',
  '#9A3671',
  '#2E5F9E',
  '#5D5F00',
  '#7D5260',
  '#006D3C',
]

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())
  const user = ref<UserInfo | null>(null)
  /** checkAuth() 是否已执行（路由守卫据此避免重复请求 /me） */
  const booted = ref(false)

  const isAuthed = computed(() => !!token.value)
  const mustChangePassword = computed(() => !!user.value?.mustChangePassword)
  const displayName = computed(() => user.value?.username ?? '')

  /** 头像背景色（确定性映射） */
  const avatarColor = computed(() => {
    const name = displayName.value
    if (!name) return AVATAR_COLORS[0]
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
    return AVATAR_COLORS[hash % AVATAR_COLORS.length]
  })

  /**
   * 自定义头像：网页图片 URL 或 QQ 头像链接。
   * 仅前端本地持久化（后端暂未提供头像存储），按用户名区分。
   * 未设置时回退到"首字母 + 头像底色"。
   */
  const avatarUrl = ref('')
  /** 头像加载失败标记（跨域/失效/非图片导致），用于回退到首字母 */
  const avatarBroken = ref(false)

  function avatarStorageKey(name: string) {
    return `156file:avatar:${name || 'guest'}`
  }

  /** 会话就绪（登录/校验通过）后，按用户名读取本地头像 */
  function loadAvatar(username: string) {
    avatarUrl.value = localStorage.getItem(avatarStorageKey(username)) || ''
    avatarBroken.value = false
  }

  /** 设置头像 URL；传空串表示移除（恢复首字母样式） */
  function setAvatar(url: string) {
    avatarUrl.value = url || ''
    avatarBroken.value = false
    const name = displayName.value
    if (url) {
      try {
        localStorage.setItem(avatarStorageKey(name), url)
      } catch {
        /* 存储失败仅本次会话生效 */
      }
    } else {
      localStorage.removeItem(avatarStorageKey(name))
    }
  }

  const hasAvatar = computed(() => !!avatarUrl.value && !avatarBroken.value)

  /** 头像加载失败时置位，UI 据此回退到首字母样式 */
  function markAvatarBroken() {
    if (avatarUrl.value) avatarBroken.value = true
  }

  /** 仅清除本地会话（不跳转,跳转由调用方 / 401 处理器负责） */
  function clearSession() {
    // 登出（含 401 失效）后停止音乐播放
    usePlayerStore().stop()
    setToken(null)
    token.value = null
    user.value = null
    avatarUrl.value = ''
    avatarBroken.value = false
  }

  /** 登录：成功后写入 token 与用户信息,返回用户（含 mustChangePassword 标记） */
  async function login(username: string, password: string): Promise<UserInfo> {
    const res = await apiLogin(username, password)
    setToken(res.token)
    token.value = res.token
    user.value = res.user
    loadAvatar(res.user.username)
    return res.user
  }

  /** 退出登录：通知服务端并清除本地会话 */
  async function logout() {
    try {
      await apiLogout()
    } catch {
      /* 网络异常也照常清除本地会话 */
    }
    clearSession()
  }

  /** 恢复登录态：有 token 时向服务端校验并刷新用户信息,失败则登出 */
  async function checkAuth(): Promise<boolean> {
    booted.value = true
    if (!token.value) return false
    try {
      const { user: me } = await apiMe()
      user.value = me
      loadAvatar(me.username)
      return true
    } catch (e) {
      // 后端不可达（进程退出）时保留会话：由全局后端离线页接管，避免误判为登录失效
      if (e instanceof ApiError && e.isNetwork) return false
      clearSession()
      return false
    }
  }

  /** 修改密码：成功后本地同步清除"必须改密"标记 */
  async function changePassword(oldPassword: string, newPassword: string) {
    await apiChangePassword(oldPassword, newPassword)
    if (user.value) user.value.mustChangePassword = false
  }

  return {
    token,
    user,
    booted,
    isAuthed,
    mustChangePassword,
    displayName,
    avatarColor,
    avatarUrl,
    avatarBroken,
    hasAvatar,
    setAvatar,
    markAvatarBroken,
    login,
    logout,
    clearSession,
    checkAuth,
    changePassword,
  }
})
