/**
 * 后端可用性状态：持续探测本地服务（server/index.mjs · /api/status）是否在线。
 *
 * - 请求层（api/client.ts）确认连接失败时，通过回调 markOffline() 立即置为离线
 * - App.vue 挂载后启动心跳：在线 5s 一次、离线 1.5s 一次，服务恢复后自动回到原页面
 * - 与 client.ts 之间用回调解耦（client 不 import 本 store，避免循环依赖）
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { API_BASE } from '@/api/client'

/** 在线时的探测间隔（ms） */
const POLL_ONLINE = 5000
/** 离线时的探测间隔（ms）：高频探测以便尽快感知服务恢复 */
const POLL_OFFLINE = 1500

export const useBackendStore = defineStore('backend', () => {
  /** 后端是否可用（初始乐观为 true，首次探测后确定） */
  const online = ref(true)
  /** 是否正在探测（错误页“重新检测”按钮据此显示 loading） */
  const checking = ref(false)
  /** 是否已完成过至少一次探测（路由守卫据此在首次进入时先确认后端可用性） */
  const probed = ref(false)
  /** 判定离线的时间戳 */
  const downSince = ref<number | null>(null)

  let timer: ReturnType<typeof setTimeout> | null = null
  let started = false

  function markOnline() {
    downSince.value = null
    online.value = true
  }

  /** 标记后端不可用（请求层确认失败 / 心跳失败时调用） */
  function markOffline() {
    if (!downSince.value) downSince.value = Date.now()
    online.value = false
  }

  /** 立即探测一次，返回后端是否在线 */
  async function probe(): Promise<boolean> {
    checking.value = true
    try {
      const res = await fetch(`${API_BASE}/status`, { cache: 'no-store' })
      // 后端自身异常也返回 JSON；解析不出说明是代理层失败（后端进程已退出）
      const data = res.ok ? await res.json().catch(() => null) : null
      if (typeof data?.source === 'string') {
        markOnline()
        return true
      }
      markOffline()
      return false
    } catch {
      markOffline()
      return false
    } finally {
      checking.value = false
      probed.value = true
    }
  }

  /** 供错误页“立即重新检测”按钮调用 */
  function retry(): Promise<boolean> {
    return probe()
  }

  function schedule() {
    if (timer) clearTimeout(timer)
    timer = setTimeout(async () => {
      await probe()
      schedule()
    }, online.value ? POLL_ONLINE : POLL_OFFLINE)
  }

  /** 启动心跳（幂等） */
  function start() {
    if (started) return
    started = true
    void probe()
    schedule()
  }

  function stop() {
    started = false
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  return { online, checking, probed, downSince, probe, retry, markOnline, markOffline, start, stop }
})
