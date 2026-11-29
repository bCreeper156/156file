<script setup lang="ts">
/**
 * 音乐播放器（AudioViewer）——完整播放器页 UI
 *
 * 实际播放由全局 usePlayerStore 的持久音频元素负责，本组件只是"读/写"该 store 的界面：
 * 因此退出本页返回文件列表后，音乐会继续播放，并可在右上角迷你播放条中继续控制。
 */
import { computed, ref, watch } from 'vue'
import type { FileItem } from '@/types'
import { formatSize } from '@/utils/format'
import { usePlayerStore } from '@/stores/usePlayerStore'

const props = withDefaults(
  defineProps<{
    item: FileItem
    /** 播放列表；为空或仅一项时退化为单曲播放 */
    playlist?: FileItem[]
  }>(),
  { playlist: () => [] },
)

const player = usePlayerStore()
const showList = ref(false)

/** 当前展示曲目：优先全局会话曲目（保证与本页一致），会话不存在时退回 props.item */
const track = computed<FileItem>(() => player.current ?? props.item)

/** 播放队列（用于列表展开显示与"仅一首"判断） */
const list = computed<FileItem[]>(() => (player.queue.length ? player.queue : [props.item]))

/** 全部播放状态来自全局 store，保证切页后不间断 */
const playing = computed(() => player.playing)
const mode = computed(() => player.mode)
const volume = computed(() => player.volume)
const playError = computed(() => player.playError)
const currentTime = computed(() => player.currentTime)
const duration = computed(() => player.duration)
const index = computed(() => player.index)
const songTitle = computed(() => player.songTitle || track.value.name.replace(/\.[^.]+$/, ''))
const songArtist = computed(() => player.songArtist)
const coverUrl = computed(() => player.coverUrl)
const discLetter = computed(() => player.discLetter)
const modeHint = computed(() => player.modeHint)

/** 进入本页（或切到另一首）时建立 / 沿用全局会话；相同会话会被自动跳过，不打断播放 */
watch(
  () => props.item.path + '::' + props.playlist.map((f) => f.path).join(','),
  () => {
    const pl = props.playlist.length > 0 ? props.playlist : [props.item]
    player.playFrom(pl, props.item)
  },
  { immediate: true },
)

/* ---------- 时间 / 进度 ---------- */
function fmt(s: number) {
  if (!Number.isFinite(s) || s <= 0) return '00:00'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

const current = computed(() => fmt(currentTime.value))
const total = computed(() => fmt(duration.value))
const progress = computed(() => (duration.value ? (currentTime.value / duration.value) * 100 : 0))

function seek(e: MouseEvent) {
  if (!duration.value) return
  const bar = e.currentTarget as HTMLElement
  const rect = bar.getBoundingClientRect()
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
  player.seekRatio(ratio)
}

/* ---------- 控制（均转发到全局 store） ---------- */
function onVolume(e: Event) {
  player.setVolume(Number((e.target as HTMLInputElement).value) / 100)
}
async function toggle() {
  await player.toggle()
}
function playAt(i: number, force = false) {
  player.playAt(i, force)
}
function prev() {
  player.prev()
}
function next() {
  player.next()
}
function cycleMode() {
  player.cycleMode()
}
</script>

<template>
  <div class="player">
    <section class="now-playing">
      <div class="disc" :class="{ spinning: playing, 'has-cover': !!coverUrl }">
        <img v-if="coverUrl" class="disc-cover" :src="coverUrl" alt="专辑封面" />
        <span v-else class="disc-letter">{{ discLetter }}</span>
      </div>

      <div class="info">
        <div class="song-title ellipsis" :title="songTitle">{{ songTitle }}</div>
        <div class="song-artist">
          {{ songArtist || (track.ext ? track.ext.toUpperCase() + ' · ' : '') + formatSize(track.size) }}
        </div>
        <div class="song-sub ellipsis">{{ track.path }}</div>
      </div>
    </section>

    <div class="seek-row">
      <span class="time">{{ current }}</span>
      <div class="bar" @click="seek"><i :style="{ width: progress + '%' }" /></div>
      <span class="time">{{ total }}</span>
    </div>

    <div class="controls">
      <button class="icon-btn" :title="modeHint" @click="cycleMode">
        <svg v-if="mode === 'shuffle'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8" /><line x1="4" y1="20" x2="21" y2="3" /><polyline points="21 16 21 21 16 21" /><line x1="15" y1="15" x2="21" y2="21" /><line x1="4" y1="4" x2="9" y2="9" /></svg>
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></svg>
        <i v-if="mode === 'loop-one'" class="mode-one">1</i>
      </button>

      <button class="icon-btn" title="上一首" @click="prev">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" /></svg>
      </button>

      <button class="play-btn" :title="playing ? '暂停' : '播放'" @click="toggle">
        <svg v-if="!playing" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
      </button>

      <button class="icon-btn" title="下一首" @click="next">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" /></svg>
      </button>

      <span class="vol-wrap" :class="{ muted: volume === 0 }">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path v-if="volume > 0 && volume <= 0.5" d="M15.5 8.5a5 5 0 0 1 0 7" /><path v-if="volume > 0.5" d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14" /><path v-if="volume === 0" d="M17 9l4 6M21 9l-4 6" /></svg>
        <input class="vol" type="range" min="0" max="100" :value="Math.round(volume * 100)" @input="onVolume" />
      </span>

      <button v-if="list.length > 1" class="icon-btn" :title="showList ? '收起列表' : '播放列表'" @click="showList = !showList">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
      </button>
    </div>

    <div v-if="playError" class="error-note">
      无法播放此文件（编码不受浏览器支持或文件已损坏），{{ list.length > 1 ? '已自动跳到下一首，' : '' }}可下载后用本地播放器打开。
    </div>

    <ul v-if="showList && list.length > 1" class="queue">
      <li
        v-for="(f, i) in list"
        :key="f.path"
        :class="{ active: i === index }"
        @click="playAt(i, true)"
      >
        <span class="q-idx">{{ i === index && playing ? '▶' : String(i + 1).padStart(2, '0') }}</span>
        <span class="q-name ellipsis">{{ f.name.replace(/\.[^.]+$/, '') }}</span>
        <span class="q-size">{{ formatSize(f.size) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.player {
  width: min(520px, calc(100vw - 48px));
  margin: 24px auto;
  padding: 24px 24px 18px;
  border-radius: var(--md-shape-card);
  background: var(--md-sys-color-surface-container-lowest);
  box-shadow: 0 8px 30px rgb(0 0 0 / 12%);
}

.now-playing {
  display: flex;
  align-items: center;
  gap: 18px;
}

.disc {
  position: relative;
  width: 96px;
  height: 96px;
  flex-shrink: 0;
  border-radius: 50%;
  background: conic-gradient(
    var(--md-sys-color-primary),
    var(--md-sys-color-tertiary),
    var(--md-sys-color-secondary),
    var(--md-sys-color-primary)
  );
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(103, 80, 164, 0.4);
}

.disc::before {
  content: '';
  position: absolute;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--md-sys-color-surface-container-lowest);
  border: 5px solid var(--md-sys-color-surface-container-high);
}

.disc.has-cover {
  background: #000;
}

.disc.has-cover::before {
  display: none;
}

.disc-cover {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.disc-letter {
  position: relative;
  z-index: 1;
  font-size: 14px;
  font-weight: 700;
  color: var(--md-sys-color-on-surface);
}

.disc.spinning {
  animation: spin 6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.info {
  min-width: 0;
}

.song-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--md-sys-color-on-surface);
}

.song-artist {
  margin-top: 3px;
  font-size: 13px;
  color: var(--md-sys-color-on-surface-variant);
}

.song-sub {
  margin-top: 6px;
  font-size: 11px;
  color: var(--md-sys-color-outline);
  font-family: var(--md-font-code);
}

.seek-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
}

.time {
  font-size: 11px;
  color: var(--md-sys-color-on-surface-variant);
  font-family: var(--md-font-code);
  min-width: 42px;
  text-align: center;
}

.bar {
  flex: 1;
  height: 5px;
  border-radius: 3px;
  background: var(--md-sys-color-surface-container-highest);
  cursor: pointer;
  position: relative;
}

.bar i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--md-sys-color-primary);
}

.controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}

.icon-btn {
  width: 38px;
  height: 38px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--md-sys-color-on-surface-variant);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: background 150ms var(--md-ease-standard), color 150ms var(--md-ease-standard);
}

.icon-btn:hover {
  background: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface);
}

.mode-one {
  position: absolute;
  right: 6px;
  bottom: 4px;
  font-style: normal;
  font-size: 9px;
  font-weight: 700;
  color: var(--md-sys-color-primary);
}

.play-btn {
  width: 52px;
  height: 52px;
  border: none;
  border-radius: 50%;
  background: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin: 0 6px;
  transition: transform 150ms var(--md-ease-standard), box-shadow 150ms var(--md-ease-standard);
}

.play-btn:hover {
  transform: scale(1.06);
  box-shadow: 0 6px 18px rgba(103, 80, 164, 0.4);
}

.vol-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--md-sys-color-on-surface-variant);
  margin-left: 6px;
}

.vol {
  width: 72px;
  accent-color: var(--md-sys-color-primary);
}

.error-note {
  margin-top: 12px;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--md-sys-color-error-container);
  color: var(--md-sys-color-on-error-container);
  font-size: 12px;
  text-align: center;
}

.queue {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  max-height: 220px;
  overflow: auto;
  border-top: 1px solid var(--md-sys-color-outline-variant);
}

.queue li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  cursor: pointer;
  font-size: 13px;
  color: var(--md-sys-color-on-surface);
}

.queue li:hover {
  background: var(--md-sys-color-surface-container-high);
}

.queue li.active {
  background: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  font-weight: 600;
}

.q-idx {
  font-family: var(--md-font-code);
  font-size: 11px;
  color: var(--md-sys-color-on-surface-variant);
  min-width: 22px;
}

.q-size {
  margin-left: auto;
  font-size: 11px;
  color: var(--md-sys-color-on-surface-variant);
}

@media (prefers-reduced-motion: reduce) {
  .disc.spinning {
    animation: none;
  }
}
</style>
