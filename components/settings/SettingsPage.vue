<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUIStore } from '@/stores/useUIStore'
import { useUserStore } from '@/stores/useUserStore'
import type { AccentColor, ThemeMode } from '@/types'
import { resetAllMemory } from '@/viewers/registry'
import { useMessage, NSwitch, NButton, NSlider, NInputNumber } from 'naive-ui'
import M3Select from '@/components/common/M3Select.vue'

type BgMethod = 'link' | 'upload'

const router = useRouter()
const uiStore = useUIStore()
const userStore = useUserStore()
const message = useMessage()

const activeTab = ref('general')

const themeOptions = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
]

const accentOptions: { value: AccentColor; name: string; color: string }[] = [
  { value: 'purple', name: '紫（默认）', color: '#6750A4' },
  { value: 'blue', name: '蓝色', color: '#1E88E5' },
  { value: 'red', name: '红色', color: '#E53935' },
  { value: 'pink', name: '粉色', color: '#EC407A' },
  { value: 'green', name: '绿色', color: '#43A047' },
  { value: 'yellow', name: '黄色', color: '#FDD835' },
]

const language = ref('zh-CN')
const defaultView = ref('list')
const contentSearch = ref(true)
const excludeDirsText = ref('C:\\Windows\nC:\\Program Files\nnode_modules')
const maxPreviewSize = ref(50)
const port = ref(3000)

const tunnelOptions = [
  { label: '局域网直连（默认）', value: 'lan' },
  { label: 'SakuraFrp / 流星加速', value: 'sakura' },
  { label: 'frp（自建）', value: 'frp' },
  { label: 'Cloudflare Tunnel', value: 'cf' },
  { label: 'Tailscale', value: 'tailscale' },
  { label: '花生壳 / 蒲公英', value: 'pgy' },
]
const tunnel = ref('lan')

const version = '0.1.0'

/** 修改密码表单 */
const pwdForm = reactive({ current: '', next: '', confirm: '' })
const changingPwd = ref(false)

async function onChangePassword() {
  if (!pwdForm.current) return message.warning('请输入当前密码')
  if (pwdForm.next.length < 6) return message.warning('新密码至少 6 位')
  if (pwdForm.next !== pwdForm.confirm) return message.warning('两次输入的新密码不一致')
  changingPwd.value = true
  try {
    await userStore.changePassword(pwdForm.current, pwdForm.next)
    pwdForm.current = ''
    pwdForm.next = ''
    pwdForm.confirm = ''
    message.success('密码已更新')
  } catch (e) {
    message.error(e instanceof Error ? e.message : '修改失败')
  } finally {
    changingPwd.value = false
  }
}

function onResetMemory() {
  resetAllMemory()
  message.success('已重置所有"打开方式"记忆')
}

function save() {
  message.success('设置已保存')
}

/* ---------- 背景图片：网页链接 / 本地上传 ---------- */
const bgMethod = ref<BgMethod>('link')
const bgLink = ref('')
const bgFileInput = ref<HTMLInputElement | null>(null)

function applyBgLink() {
  const v = bgLink.value.trim()
  if (!v) return message.warning('请输入图片网址')
  // 先预载，能正常加载才应用；避免地址失效/被防盗链拦截时点了却毫无变化
  const img = new Image()
  img.onload = () => {
    uiStore.setBackgroundImage(v)
    message.success('已应用背景图片')
  }
  img.onerror = () => message.error('图片无法加载，请检查网址是否有效或换一张图片')
  img.src = v
}

function openBgPicker() {
  bgFileInput.value?.click()
}

/**
 * 把本地图片等比缩小并压缩为 JPEG dataURL，再交给背景渲染与持久化。
 * 原因：原图直接转 dataURL 通常远超 localStorage 配额——写入被静默丢弃，
 * 导致上传的新背景无法保存、刷新后回落到最初那张；超大 inline 图在 CSS
 * 背景里还可能画不出来而变纯色。经此压缩后可稳定显示并持久化。
 */
function downscaleImage(file: File, maxDim = 1920, quality = 0.86): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      try {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
        const w = Math.max(1, Math.round(img.naturalWidth * scale))
        const h = Math.max(1, Math.round(img.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('canvas 不可用'))
        // 白底：避免透明 PNG 合成出黑底
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        const data = canvas.toDataURL('image/jpeg', quality)
        if (!data || data === 'data:,') return reject(new Error('图片编码失败'))
        resolve(data)
      } catch (e) {
        reject(e instanceof Error ? e : new Error('图片处理失败'))
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片加载失败'))
    }
    img.src = objectUrl
  })
}

async function onBgFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) return message.error('请选择图片文件')
  try {
    const data = await downscaleImage(file)
    uiStore.setBackgroundImage(data)
    message.success('已应用背景图片')
  } catch {
    // 压缩失败则降级：直接按原图读取（仅本次会话尽量显示，不做持久化）
    const reader = new FileReader()
    reader.onload = () => {
      uiStore.setBackgroundImage(String(reader.result || ''))
      message.success('已应用背景图片')
    }
    reader.onerror = () => message.error('读取图片失败')
    reader.readAsDataURL(file)
  }
}

function removeBg() {
  uiStore.clearBackground()
  message.success('已恢复纯色背景')
}

/* ---------- 头像：网页链接 / QQ 头像 ---------- */
const avatarMode = ref<'link' | 'qq'>('link')
const avatarLink = ref('')
const qqNumber = ref('')

function applyAvatar() {
  let url = ''
  if (avatarMode.value === 'link') {
    url = avatarLink.value.trim()
    if (!url) return message.warning('请输入头像图片网址')
  } else {
    const qq = qqNumber.value.trim()
    if (!/^\d{5,11}$/.test(qq)) return message.warning('请输入正确的 QQ 号（5-11 位数字）')
    // QQ 官方公开头像接口
    url = `https://q2.qlogo.cn/headimg_dl?dst_uin=${qq}&spec=100`
  }
  userStore.setAvatar(url)
  message.success('头像已更新')
}

function removeAvatar() {
  userStore.setAvatar('')
  message.success('已恢复默认头像')
}
</script>

<template>
  <div class="settings-page">
    <header class="settings-head">
      <button class="md-icon-btn" title="返回" @click="router.back()">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </button>
      <h1>设置</h1>
    </header>

    <div class="settings-body">
      <aside class="settings-tabs md-card">
        <button
          class="tab-item"
          :class="{ on: activeTab === 'general' }"
          @click="activeTab = 'general'"
        >
          ⚙️ 常规
        </button>
        <button
          class="tab-item"
          :class="{ on: activeTab === 'search' }"
          @click="activeTab = 'search'"
        >
          🔍 搜索
        </button>
        <button
          class="tab-item"
          :class="{ on: activeTab === 'preview' }"
          @click="activeTab = 'preview'"
        >
          👁️ 预览
        </button>
        <button
          class="tab-item"
          :class="{ on: activeTab === 'account' }"
          @click="activeTab = 'account'"
        >
          👤 账号
        </button>
        <button
          class="tab-item"
          :class="{ on: activeTab === 'network' }"
          @click="activeTab = 'network'"
        >
          🌐 网络
        </button>
        <button
          class="tab-item"
          :class="{ on: activeTab === 'about' }"
          @click="activeTab = 'about'"
        >
          ℹ️ 关于
        </button>
      </aside>

      <div class="settings-content md-card">
        <!-- 常规 -->
        <section v-if="activeTab === 'general'" class="tab-panel">
          <h2>常规</h2>
          <div class="setting-row">
            <div class="setting-label">
              <div>默认视图模式</div>
              <div class="setting-desc">进入文件夹时的默认展示方式</div>
            </div>
            <M3Select
              :model-value="defaultView"
              width="160px"
              aria-label="默认视图模式"
              :options="[
                { label: '详细信息（列表）', value: 'list' },
                { label: '缩略图（网格）', value: 'grid' },
              ]"
              @update:model-value="(v) => (defaultView = String(v))"
            />
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>主题</div>
              <div class="setting-desc">跟随系统 / 浅色 / 深色，选择存于 localStorage</div>
            </div>
            <M3Select
              :model-value="uiStore.themeMode"
              width="160px"
              aria-label="主题"
              :options="themeOptions"
              @update:model-value="(v) => (uiStore.themeMode = v as ThemeMode)"
            />
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>主题色（色系）</div>
              <div class="setting-desc">界面主色 / 高亮色，选择存于 localStorage</div>
            </div>
            <div class="accent-picker" role="radiogroup" aria-label="主题色">
              <button
                v-for="opt in accentOptions"
                :key="opt.value"
                class="accent-swatch"
                :class="{ on: uiStore.colorAccent === opt.value }"
                :style="{ '--swatch': opt.color }"
                :title="opt.name"
                role="radio"
                :aria-checked="uiStore.colorAccent === opt.value"
                @click="uiStore.colorAccent = opt.value"
              >
                <span class="swatch-dot"></span>
                <span class="swatch-name">{{ opt.name }}</span>
              </button>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>毛玻璃（玻璃质感）</div>
              <div class="setting-desc">
                侧栏 / 顶栏 / 卡片等玻璃效果；模糊 20px、面板完全通透（仅透出并模糊背景，不带底色）
              </div>
            </div>
            <NSwitch v-model:value="uiStore.glassEnabled" />
          </div>
          <div class="setting-row align-start">
            <div class="setting-label">
              <div>背景图片（壁纸）</div>
              <div class="setting-desc">
                支持网页图片链接或本地上传；启用后界面以毛玻璃透出壁纸，纯色背景请点「移除背景」
              </div>
            </div>
            <div class="bg-control">
              <div
                v-if="uiStore.backgroundImage"
                class="bg-preview"
                :style="{ backgroundImage: `url('${uiStore.backgroundImage}')` }"
              ></div>
              <div class="bg-methods">
                <button class="method-tab" :class="{ on: bgMethod === 'link' }" @click="bgMethod = 'link'">
                  网页链接
                </button>
                <button class="method-tab" :class="{ on: bgMethod === 'upload' }" @click="bgMethod = 'upload'">
                  本地上传
                </button>
              </div>
              <div v-if="bgMethod === 'link'" class="bg-link-row">
                <input
                  v-model="bgLink"
                  class="pwd-input"
                  style="flex: 1"
                  placeholder="https:// 图片地址"
                  @keyup.enter="applyBgLink"
                />
                <NButton size="small" type="primary" @click="applyBgLink">应用</NButton>
              </div>
              <div v-else class="bg-link-row">
                <input
                  ref="bgFileInput"
                  type="file"
                  accept="image/*"
                  style="display: none"
                  @change="onBgFile"
                />
                <NButton size="small" secondary @click="openBgPicker">选择本地图片</NButton>
              </div>
              <NButton
                v-if="uiStore.backgroundImage"
                size="small"
                tertiary
                type="warning"
                @click="removeBg"
              >
                移除背景
              </NButton>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>语言</div>
              <div class="setting-desc">界面显示语言</div>
            </div>
            <M3Select
              :model-value="language"
              width="160px"
              aria-label="界面语言"
              :options="[
                { label: '简体中文', value: 'zh-CN' },
                { label: 'English', value: 'en-US' },
              ]"
              @update:model-value="(v) => (language = String(v))"
            />
          </div>
        </section>

        <!-- 搜索 -->
        <section v-else-if="activeTab === 'search'" class="tab-panel">
          <h2>搜索</h2>
          <div class="setting-row">
            <div class="setting-label">
              <div>启用内容全文检索</div>
              <div class="setting-desc">基于 Tantivy 索引文件内容（文件名为 Everything）</div>
            </div>
            <NSwitch v-model:value="contentSearch" />
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>排除目录</div>
              <div class="setting-desc">不参与索引与搜索的目录（每行一个）</div>
            </div>
            <textarea
              v-model="excludeDirsText"
              class="exclude-area"
              rows="4"
              placeholder="C:\Windows&#10;C:\Program Files"
            />
          </div>
        </section>

        <!-- 预览 -->
        <section v-else-if="activeTab === 'preview'" class="tab-panel">
          <h2>预览</h2>
          <div class="setting-row">
            <div class="setting-label">
              <div>最大预览文件大小</div>
              <div class="setting-desc">超过该大小的文件不再尝试在线预览</div>
            </div>
            <div class="slider-wrap">
              <NSlider v-model:value="maxPreviewSize" :min="1" :max="500" :step="1" style="width: 200px" />
              <span class="slider-val">{{ maxPreviewSize }} MB</span>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>文件关联（打开方式记忆）</div>
              <div class="setting-desc">重置所有"打开方式"的选择记忆</div>
            </div>
            <NButton tertiary type="warning" @click="onResetMemory">重置记忆</NButton>
          </div>
        </section>

        <!-- 账号 -->
        <section v-else-if="activeTab === 'account'" class="tab-panel">
          <h2>账号</h2>
          <div class="setting-row">
            <div class="setting-label">
              <div>当前账号</div>
              <div class="setting-desc">登录后由 JWT 鉴权，数据存储于服务端 users.json</div>
            </div>
            <div class="account-info">
              <span
                class="account-avatar"
                :class="{ has: userStore.hasAvatar }"
                :style="userStore.hasAvatar ? undefined : { background: userStore.avatarColor }"
              >
                <img
                  v-if="userStore.hasAvatar"
                  class="account-avatar-img"
                  :src="userStore.avatarUrl"
                  alt="头像"
                  @error="userStore.markAvatarBroken()"
                />
                <template v-else>{{ userStore.displayName.slice(0, 1).toUpperCase() }}</template>
              </span>
              <div>
                <div class="account-name">{{ userStore.displayName }}</div>
                <div class="account-role">{{ userStore.user?.role ?? '' }}</div>
              </div>
            </div>
          </div>
          <div class="setting-row align-start">
            <div class="setting-label">
              <div>头像</div>
              <div class="setting-desc">支持网页图片链接或 QQ 头像；加载失败自动回退为首字母样式</div>
            </div>
            <div class="bg-control">
              <div
                class="avatar-preview"
                :class="{ has: userStore.hasAvatar }"
                :style="userStore.hasAvatar ? undefined : { background: userStore.avatarColor }"
              >
                <img
                  v-if="userStore.hasAvatar"
                  :src="userStore.avatarUrl"
                  alt="头像"
                  @error="userStore.markAvatarBroken()"
                />
                <span v-else>{{ userStore.displayName.slice(0, 1).toUpperCase() }}</span>
              </div>
              <div class="bg-methods">
                <button class="method-tab" :class="{ on: avatarMode === 'link' }" @click="avatarMode = 'link'">
                  网页链接
                </button>
                <button class="method-tab" :class="{ on: avatarMode === 'qq' }" @click="avatarMode = 'qq'">
                  QQ 头像
                </button>
              </div>
              <div v-if="avatarMode === 'link'" class="bg-link-row">
                <input
                  v-model="avatarLink"
                  class="pwd-input"
                  style="flex: 1"
                  placeholder="https:// 头像图片地址"
                  @keyup.enter="applyAvatar"
                />
                <NButton size="small" type="primary" @click="applyAvatar">应用</NButton>
              </div>
              <div v-else class="bg-link-row">
                <input
                  v-model="qqNumber"
                  class="pwd-input"
                  style="width: 150px"
                  placeholder="QQ 号"
                  @keyup.enter="applyAvatar"
                />
                <NButton size="small" type="primary" @click="applyAvatar">使用</NButton>
              </div>
              <NButton
                v-if="userStore.avatarUrl"
                size="small"
                tertiary
                type="warning"
                @click="removeAvatar"
              >
                移除头像
              </NButton>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>修改密码</div>
              <div class="setting-desc">修改后立即生效，下次登录使用新密码</div>
            </div>
            <div class="pwd-form">
              <input v-model="pwdForm.current" class="pwd-input" type="password" placeholder="当前密码" autocomplete="current-password" />
              <input v-model="pwdForm.next" class="pwd-input" type="password" placeholder="新密码（至少 6 位）" autocomplete="new-password" />
              <input v-model="pwdForm.confirm" class="pwd-input" type="password" placeholder="确认新密码" autocomplete="new-password" />
              <NButton type="primary" :loading="changingPwd" @click="onChangePassword">确认修改</NButton>
            </div>
          </div>
        </section>

        <!-- 网络 -->
        <section v-else-if="activeTab === 'network'" class="tab-panel">
          <h2>网络</h2>
          <div class="setting-row">
            <div class="setting-label">
              <div>监听端口</div>
              <div class="setting-desc">后端 HTTP 服务端口（Phase 8 生效）</div>
            </div>
            <NInputNumber v-model:value="port" :min="1024" :max="65535" style="width: 140px" />
          </div>
          <div class="setting-row">
            <div class="setting-label">
              <div>内网穿透方案</div>
              <div class="setting-desc">应用层不绑定任何穿透服务，仅提供配置引导</div>
            </div>
            <M3Select
              :model-value="tunnel"
              :options="tunnelOptions"
              width="220px"
              aria-label="内网穿透方案"
              @update:model-value="(v) => (tunnel = String(v))"
            />
          </div>
          <div class="tunnel-hint">
            💡 穿透教程将在 Phase 10 提供。鉴权由应用自身 JWT 完成，不依赖穿透层。
          </div>
        </section>

        <!-- 关于 -->
        <section v-else class="tab-panel">
          <h2>关于</h2>
          <div class="about-card">
            <div class="about-logo">156file</div>
            <div class="about-version">版本 {{ version }}</div>
            <p class="about-desc">
              一款运行在本地机器上的 Web 文件管理器。<br />
              文件浏览 · 秒搜 · 全文检索 · 多格式预览 · 大文件分析 · 临时分享
            </p>
            <div class="about-meta">文档版本 v1.0 | 作者 Creeper156</div>
          </div>
        </section>

        <div class="save-row">
          <NButton type="primary" @click="save">保存设置</NButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-page {
  min-height: 100vh;
  background: var(--md-sys-color-background);
}

.settings-head {
  height: var(--md-topbar-height);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface);
  position: sticky;
  top: 0;
  z-index: 10;
}

.settings-head h1 {
  font-size: 17px;
  font-weight: 700;
  margin: 0;
}

.settings-body {
  max-width: 980px;
  margin: 0 auto;
  padding: 20px 16px 40px;
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.settings-tabs {
  width: 180px;
  flex-shrink: 0;
  padding: 8px;
  position: sticky;
  top: calc(var(--md-topbar-height) + 16px);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 14px;
  border: none;
  border-radius: 20px;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 14px;
  cursor: pointer;
  text-align: left;
  transition: background-color 150ms var(--md-ease-standard);
}

.tab-item:hover {
  background: var(--md-sys-color-surface-container-high);
}

.tab-item.on {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  font-weight: 600;
}

.settings-content {
  flex: 1;
  padding: 24px;
  min-width: 0;
}

.tab-panel h2 {
  font-size: 18px;
  margin: 0 0 8px;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 0;
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  flex-wrap: wrap;
}

.setting-label {
  font-size: 14px;
}

.setting-desc {
  margin-top: 4px;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.exclude-area {
  width: 280px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--md-sys-color-outline);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface);
  font-family: var(--md-font-code);
  font-size: 12px;
  resize: vertical;
  outline: none;
}

.exclude-area:focus {
  border-color: var(--md-sys-color-primary);
}

.slider-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider-val {
  font-size: 13px;
  color: var(--md-sys-color-primary);
  font-weight: 600;
  min-width: 48px;
}

.accent-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-width: 420px;
}

.accent-swatch {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 18px;
  border: 1px solid var(--md-sys-color-outline-variant);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface);
  font-size: 13px;
  cursor: pointer;
  transition: border-color 150ms var(--md-ease-standard), box-shadow 150ms var(--md-ease-standard);
}

.accent-swatch:hover {
  border-color: var(--md-sys-color-on-surface);
}

.accent-swatch.on {
  border-color: var(--md-sys-color-primary);
  box-shadow: 0 0 0 2px var(--md-sys-color-primary-container);
  font-weight: 600;
}

.swatch-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--swatch);
  border: 1px solid rgba(0, 0, 0, 0.15);
  flex-shrink: 0;
}

.swatch-name {
  white-space: nowrap;
}

.account-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.account-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 16px;
  overflow: hidden;
  flex-shrink: 0;
}

.account-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 顶部对齐：描述文字较长的控件行 */
.align-start {
  align-items: flex-start;
}

/* 设置控件列容器（背景图 / 头像通用） */
.bg-control {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  width: 320px;
  max-width: 100%;
}

.bg-preview {
  width: 320px;
  max-width: 100%;
  height: 96px;
  border-radius: 12px;
  border: 1px solid var(--md-sys-color-outline-variant);
  background-size: cover;
  background-position: center;
}

.avatar-preview {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 20px;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline-variant);
}

.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 已设头像：图片完全接管，去掉默认底色与描边，避免“留边” */
.account-avatar.has,
.avatar-preview.has {
  background: transparent !important;
  border: none;
}

.bg-methods {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: 20px;
  background: var(--md-sys-color-surface-container-high);
}

.method-tab {
  border: none;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  font-size: 13px;
  padding: 5px 14px;
  border-radius: 18px;
  cursor: pointer;
  transition: background-color 150ms var(--md-ease-standard), color 150ms var(--md-ease-standard);
}

.method-tab:hover {
  background: var(--md-sys-color-surface-container-highest);
}

.method-tab.on {
  background: var(--md-sys-color-surface);
  color: var(--md-sys-color-primary);
  font-weight: 600;
}

.bg-link-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.account-name {
  font-size: 14px;
  font-weight: 600;
}

.account-role {
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}

.pwd-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 260px;
}

.pwd-input {
  height: 40px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--md-sys-color-outline);
  background: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface);
  font-size: 14px;
  outline: none;
}

.pwd-input:focus {
  border-color: var(--md-sys-color-primary);
}

.tunnel-hint {
  margin-top: 16px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  font-size: 13px;
}

.about-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 0;
  text-align: center;
}

.about-logo {
  font-size: 36px;
  font-weight: 800;
  background: linear-gradient(135deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.about-version {
  font-size: 13px;
  color: var(--md-sys-color-on-surface-variant);
}

.about-desc {
  font-size: 14px;
  line-height: 1.8;
  color: var(--md-sys-color-on-surface-variant);
}

.about-meta {
  font-size: 12px;
  color: var(--md-sys-color-outline);
}

.save-row {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
}

@media (max-width: 767px) {
  .settings-body {
    flex-direction: column;
  }
  .settings-tabs {
    width: 100%;
    position: static;
    flex-direction: row;
    overflow-x: auto;
  }
  .tab-item {
    flex-shrink: 0;
  }
}
</style>
