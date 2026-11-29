/** 认证相关接口：登录 / 当前用户 / 退出 / 修改密码 */
import { apiGet, apiPost } from './client'

/** 服务端返回的公开用户信息（不含密码等敏感字段） */
export interface UserInfo {
  id: string
  username: string
  role: string
  /** 首次登录（初始账号）强制要求修改密码 */
  mustChangePassword: boolean
}

export interface LoginResult {
  token: string
  user: UserInfo
}

/** 登录：成功返回 token 与用户信息；失败抛 ApiError(401) */
export function apiLogin(username: string, password: string): Promise<LoginResult> {
  return apiPost<LoginResult>('/auth/login', { username, password })
}

/** 获取当前登录用户（用于刷新登录态） */
export function apiMe(): Promise<{ user: UserInfo }> {
  return apiGet<{ user: UserInfo }>('/auth/me')
}

/** 退出登录：JWT 无状态,服务端仅确认,前端负责清除本地 token */
export function apiLogout(): Promise<{ ok: boolean }> {
  return apiPost<{ ok: boolean }>('/auth/logout')
}

/** 修改密码：校验原密码,成功后清除"首次登录必须改密"标记 */
export function apiChangePassword(oldPassword: string, newPassword: string): Promise<{ ok: boolean }> {
  return apiPost<{ ok: boolean }>('/auth/change-password', { oldPassword, newPassword })
}
