/**
 * 与本地 Node 后端（server/index.mjs）通信的统一客户端。
 *
 * - 自动为请求附加 `Authorization: Bearer <token>`（token 持久化于 localStorage）
 * - 资源 URL（图片/视频/下载等）无法携带请求头,改为在 query 附加 token
 * - 401 时触发全局回调（由 main.ts 注册,负责跳转登录页）
 */

export const API_BASE = '/api'

/** token 的 localStorage 键名 */
export const TOKEN_KEY = '156file:token'

export interface ApiStatus {
  source: 'everything' | 'scan'
  everythingPort: number | null
}

/* ---------- token 管理 ---------- */

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/* ---------- 统一错误类型 ---------- */

export class ApiError extends Error {
  status: number
  /** 是否鉴权失败（401）——调用方据此决定是否降级到 Mock */
  isAuth: boolean
  /** 是否为连接失败（后端进程已退出 / 端口未监听 / 开发代理失败）——调用方据此区分“服务关闭”与业务错误 */
  isNetwork: boolean

  constructor(status: number, message: string, isAuth = false, isNetwork = false) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.isAuth = isAuth
    this.isNetwork = isNetwork
  }
}

/* ---------- 401 全局处理（由 main.ts 注册,避免 client 与 router 循环依赖） ---------- */

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

/* ---------- 后端不可达全局处理（由 main.ts 注册,切换到错误界面） ---------- */

let backendDownHandler: (() => void) | null = null

export function setBackendDownHandler(handler: (() => void) | null) {
  backendDownHandler = handler
}

/** 请求层确认后端不可达时通知全局（后端离线错误页） */
export function notifyBackendDown() {
  backendDownHandler?.()
}

/* ---------- 统一请求 ---------- */

async function request<T>(apiPath: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (init.body && typeof init.body === 'string') headers['Content-Type'] = 'application/json'

  // fetch 抛错 = 连接失败（后端进程已退出）
  let res: Response
  try {
    res = await fetch(API_BASE + apiPath, { ...init, headers })
  } catch {
    notifyBackendDown()
    throw new ApiError(0, '后端服务已关闭，请重新开启后端后使用', false, true)
  }

  if (res.status === 401) {
    unauthorizedHandler?.()
    throw new ApiError(401, '登录已过期，请重新登录', true)
  }
  if (!res.ok) {
    let message = `API ${res.status}`
    let parsed = false
    try {
      const data = await res.json()
      parsed = true
      if (typeof data?.error === 'string') message = data.error
    } catch {
      /* 保留默认消息 */
    }
    // 后端错误一律返回 JSON；解析不出 JSON 说明是开发代理失败（后端不可达）
    if (!parsed) {
      notifyBackendDown()
      throw new ApiError(res.status, '后端服务已关闭，请重新开启后端后使用', false, true)
    }
    throw new ApiError(res.status, message)
  }
  return (await res.json()) as T
}

export function apiGet<T>(apiPath: string): Promise<T> {
  return request<T>(apiPath)
}

export function apiPost<T>(apiPath: string, body?: unknown): Promise<T> {
  return request<T>(apiPath, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

let _status: ApiStatus | null = null

/** 数据源状态：everything = NTFS 索引；scan = 文件系统扫描（公开接口,带缓存） */
export async function apiStatus(): Promise<ApiStatus> {
  if (_status) return _status
  try {
    const res = await fetch(`${API_BASE}/status`)
    if (!res.ok) {
      notifyBackendDown()
      return { source: 'scan', everythingPort: null }
    }
    _status = (await res.json()) as ApiStatus
    return _status
  } catch {
    notifyBackendDown()
    return { source: 'scan', everythingPort: null }
  }
}

/** 生成真实文件资源的 URL（图片缩略图 / 视频音频流 / 文本内容 / 下载）。
 *  <img>/<video> 等标签无法自定义请求头,故通过 query 携带 token。 */
export function fileUrl(
  webPath: string,
  kind: 'file' | 'thumb' | 'content' | 'textbytes' | 'download' = 'file',
  max = 0,
): string {
  const enc = encodeURIComponent(webPath)
  const token = getToken()
  const auth = token ? `&token=${encodeURIComponent(token)}` : ''
  switch (kind) {
    case 'thumb':
      return `${API_BASE}/thumb?path=${enc}${auth}`
    case 'content':
      return `${API_BASE}/content?path=${enc}${max ? `&max=${max}` : ''}${auth}`
    case 'textbytes':
      return `${API_BASE}/textbytes?path=${enc}${max ? `&max=${max}` : ''}${auth}`
    case 'download':
      return `${API_BASE}/download?path=${enc}${auth}`
    default:
      return `${API_BASE}/file?path=${enc}${auth}`
  }
}

/**
 * 以「下载」方式触发浏览器保存文件。
 * 相比 window.location.href（可能被浏览器内联预览），
 * 用带 download 属性的 <a> 明确指示浏览器保存为文件。
 */
export function triggerDownload(url: string, filename?: string) {
  const a = document.createElement('a')
  a.href = url
  if (filename) a.download = filename
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
