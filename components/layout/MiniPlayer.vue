<script setup lang="ts">
/**
 * 右上角迷你播放条
 *
 * 退出播放器页返回文件列表后，若仍有播放会话则在此处淡出出现，可：
 * - 播放 / 暂停、下一首
 * - 点击歌曲信息跳回完整播放器页
 * - 点击 [×] 停止播放并关闭迷你条（清空全局会话）
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePlayerStore } from '@/stores/usePlayerStore'
import { formatSize } from '@/utils/format'

const router = useRouter()
const player = usePlayerStore()

const current = computed(() => player.current)
const progress = computed(() =>
  player.duration > 0 ? (player.currentTime / player.duration) * 100 : 0,
)

function openFull() {
  const t = current.value
  if (!t) return
  router.push(`/preview/${encodeURIComponent(t.id)}`)
}

function stop() {
  player.stop()
}
</script>

<template>
  <Transition name="mini-fade">
    <div v-if="player.hasSession && current" class="mini-player">
      <!-- 封面 / 首字 -->
      <button class="mp-art" title="展开播放器" @click="openFull">
        <img v-if="player.coverUrl" :src="player.coverUrl" alt="封面" />
        <span v-else>{{ player.discLetter }}</span>
      </button>

      <!-- 歌曲信息 -->
      <div class="mp-info" title="展开播放器" @click="openFull">
        <div class="mp-title ellipsis">{{ player.songTitle }}</div>
        <div class="mp-sub ellipsis">
          {{ player.songArtist || (current.ext ? current.ext.toUpperCase() + ' · ' : '') + formatSize(current.size) }}
        </div>
        <div class="mp-bar"><i :style="{ width: progress + '%' }" /></div>
      </div>

      <!-- 控制 -->
      <div class="mp-ctrl">
        <button class="mp-btn" :title="player.playing ? '暂停' : '播放'" @click="player.toggle()">
          <svg v-if="player.playing" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        </button>
        <button v-if="player.queue.length > 1" class="mp-btn" title="下一首" @click="player.next()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" /></svg>
        </button>
      </div>

      <!-- 停止并关闭 -->
      <button class="mp-close" title="停止播放并关闭" @click="stop">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.mini-player {
  position: fixed;
  top: calc(var(--md-topbar-height) + 60px);
  right: 20px;
  z-index: 500;
  animation: mini-in 0.25s var(--md-ease-standard);
  transform-origin: top right;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(360px, calc(100vw - 40px));
  padding: 8px 8px 8px 10px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--md-sys-color-surface-container-high) 92%, transparent);
  backdrop-filter: blur(12px);
  border: 1px solid var(--md-sys-color-outline-variant);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22);
  font-family: var(--md-font-ui, sans-serif);
}

.mp-art {
  position: relative;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  border: none;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  background: conic-gradient(
    var(--md-sys-color-primary),
    var(--md-sys-color-tertiary),
    var(--md-sys-color-secondary),
    var(--md-sys-color-primary)
  );
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--md-sys-color-on-primary);
  font-weight: 700;
  padding: 0;
}

.mp-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.mp-info {
  flex: 1;
  min-width: 0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mp-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--md-sys-color-on-surface);
}

.mp-sub {
  font-size: 11px;
  color: var(--md-sys-color-on-surface-variant);
}

.mp-bar {
  margin-top: 3px;
  height: 3px;
  border-radius: 2px;
  background: var(--md-sys-color-surface-container-highest);
  overflow: hidden;
}

.mp-bar i {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--md-sys-color-primary);
  transition: width 200ms linear;
}

.mp-ctrl {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.mp-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--md-sys-color-on-surface);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.mp-btn:hover {
  background: var(--md-sys-color-surface-container-lowest);
}

.mp-close {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.mp-close:hover {
  background: var(--md-sys-color-error-container);
  color: var(--md-sys-color-on-error-container);
}

/* 进入用元素自身的 keyframes 淡入，退出用 Transition 淡出 */
@keyframes mini-in {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mini-fade-leave-active {
  transition: opacity 220ms var(--md-ease-standard),
    transform 220ms var(--md-ease-standard);
}

.mini-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
