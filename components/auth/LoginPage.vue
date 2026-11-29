<script setup lang="ts">
/**
 * 登录页
 * - 步骤一：账号密码登录
 * - 步骤二：初始账号首次登录后强制修改密码（见《用户系统设想.md》）
 */
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import { useUserStore } from '@/stores/useUserStore'
import { ApiError } from '@/api/client'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const userStore = useUserStore()

type Step = 'login' | 'change-password'
const step = ref<Step>('login')
const loading = ref(false)

const loginForm = reactive({ username: '', password: '' })
const pwdForm = reactive({ current: '', next: '', confirm: '' })

/** 登录成功后的跳转目标（仅接受站内路径,防 open redirect） */
const redirect = ref<string>('/')
const raw = route.query.redirect
if (typeof raw === 'string' && raw.startsWith('/')) redirect.value = raw

function errorText(e: unknown): string {
  if (e instanceof ApiError) return e.message
  return '网络异常,请稍后重试'
}

async function onLogin() {
  if (!loginForm.username.trim() || !loginForm.password) {
    message.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  try {
    const user = await userStore.login(loginForm.username.trim(), loginForm.password)
    if (user.mustChangePassword) {
      step.value = 'change-password'
      message.info('首次登录,请先设置新密码')
    } else {
      router.push(redirect.value)
    }
  } catch (e) {
    message.error(errorText(e))
  } finally {
    loading.value = false
  }
}

async function onChangePassword() {
  if (!pwdForm.current) {
    message.warning('请输入当前密码')
    return
  }
  if (pwdForm.next.length < 6) {
    message.warning('新密码至少 6 位')
    return
  }
  if (pwdForm.next !== pwdForm.confirm) {
    message.warning('两次输入的新密码不一致')
    return
  }
  loading.value = true
  try {
    await userStore.changePassword(pwdForm.current, pwdForm.next)
    message.success('密码已更新')
    router.push(redirect.value)
  } catch (e) {
    message.error(errorText(e))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="card" :class="`step-${step}`">
      <header class="brand">
        <div class="logo">156</div>
        <h1>156file</h1>
        <p>本地 Web 文件管理器</p>
      </header>

      <!-- 步骤一：登录 -->
      <form v-if="step === 'login'" class="form" @submit.prevent="onLogin">
        <input
          v-model="loginForm.username"
          class="field"
          type="text"
          placeholder="用户名"
          autocomplete="username"
          :disabled="loading"
        />
        <input
          v-model="loginForm.password"
          class="field"
          type="password"
          placeholder="密码"
          autocomplete="current-password"
          :disabled="loading"
          @keyup.enter="onLogin"
        />
        <button class="btn" type="submit" :disabled="loading">
          {{ loading ? '登录中…' : '登录' }}
        </button>
        <p v-if="!userStore.booted" class="hint">初始账号 admin / admin123,首次登录需改密</p>
      </form>

      <!-- 步骤二：首次登录强制修改密码 -->
      <form v-else class="form" @submit.prevent="onChangePassword">
        <p class="step-title">设置新密码</p>
        <input
          v-model="pwdForm.current"
          class="field"
          type="password"
          placeholder="当前密码"
          autocomplete="current-password"
          :disabled="loading"
        />
        <input
          v-model="pwdForm.next"
          class="field"
          type="password"
          placeholder="新密码（至少 6 位）"
          autocomplete="new-password"
          :disabled="loading"
        />
        <input
          v-model="pwdForm.confirm"
          class="field"
          type="password"
          placeholder="确认新密码"
          autocomplete="new-password"
          :disabled="loading"
          @keyup.enter="onChangePassword"
        />
        <button class="btn" type="submit" :disabled="loading">
          {{ loading ? '提交中…' : '确认修改' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  height: 100vh;
  display: grid;
  place-items: center;
  background:
    radial-gradient(1200px 600px at 15% 0%, var(--md-sys-color-primary-container), transparent 60%),
    radial-gradient(1000px 500px at 100% 100%, var(--md-sys-color-secondary-container), transparent 55%),
    var(--md-sys-color-surface);
}

.card {
  width: min(400px, calc(100vw - 48px));
  padding: 40px 36px 32px;
  border-radius: var(--md-shape-card);
  background: var(--md-sys-color-surface-container-lowest);
  box-shadow: 0 8px 30px rgb(0 0 0 / 12%);
}

.brand {
  text-align: center;
  margin-bottom: 28px;
}
.logo {
  width: 56px;
  height: 56px;
  margin: 0 auto 12px;
  display: grid;
  place-items: center;
  border-radius: 18px;
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 1px;
}
.brand h1 {
  margin: 0;
  font-size: 26px;
  color: var(--md-sys-color-on-surface);
}
.brand p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--md-sys-color-on-surface-variant);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.step-title {
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--md-sys-color-on-surface-variant);
}
.field {
  height: 48px;
  padding: 0 16px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-shape-field);
  background: var(--md-sys-color-surface);
  color: var(--md-sys-color-on-surface);
  font-size: 15px;
  outline: none;
  transition: border-color 160ms var(--md-ease-standard);
}
.field::placeholder {
  color: var(--md-sys-color-on-surface-variant);
}
.field:focus {
  border-color: var(--md-sys-color-primary);
}

.btn {
  height: 48px;
  margin-top: 6px;
  border: none;
  border-radius: var(--md-shape-button);
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition:
    filter 160ms var(--md-ease-standard),
    opacity 160ms var(--md-ease-standard);
}
.btn:hover {
  filter: brightness(1.06);
}
.btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.hint {
  margin: 0;
  text-align: center;
  font-size: 12px;
  color: var(--md-sys-color-on-surface-variant);
}
</style>
