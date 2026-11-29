import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { FileItem } from '@/types'
import { fileUrl } from '@/api/client'
import { isAudio } from '@/utils/format'
import { apiReadAudioMeta } from '@/api/ops'

/**
 * 全局音频播放器 store
 *
 * 核心思想：音频元素（HTMLAudioElement）在 store 内创建一次并持久存在，
 * 不依赖任何路由组件，因此离开"播放器页"返回文件列表后音乐仍不间断播放。
 * - 完整播放器页（AudioViewer）与右上角迷你播放条（MiniPlayer）都只读/写本 store。
 * - [x] 关闭 = stop()：停止播放并清空会话，迷你条随之淡出。
 */

export type PlayMode = 'loop-list' | 'loop-one' | 'shuffle'

const VOLUME_KEY = '156file:audio-volume'

function stripExt(name: string): string {
  return name.replace(/\.[^.]+$/, '')
}

function parseArtistFromName(name: string): string {
  const stem = stripExt(name)
  const idx = stem.lastIndexOf(' - ')
  return idx > 0 ? stem.slice(0, idx).trim() : ''
}

function defaultVolume(): number {
  const v = Number(localStorage.getItem(VOLUME_KEY))
  return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.85
}

type CoverMeta = { title: string; artist: string; coverUrl: string }
const metaCache = new Map<string, CoverMeta>()
let metaToken = 0

export const usePlayerStore = defineStore('player', () => {
  /* ---------- 状态 ---------- */
  const queue = ref<FileItem[]>([])
  const index = ref(0)
  const playing = ref(false)
  const currentTime = ref(0)
  const duration = ref(0)
  const volume = ref(defaultVolume())
  const mode = ref<PlayMode>('loop-list')
  const playError = ref(false)

  const songTitle = ref('')
  const songArtist = ref('')
  const coverUrl = ref('')

  /** 持久音频元素：跨路由存活的关键 */
  const audio = new Audio()
  audio.preload = 'metadata'
  audio.volume = volume.value

  /* ---------- 派生 ---------- */
  const current = computed<FileItem | null>(() => queue.value[index.value] ?? null)
  const hasSession = computed(() => queue.value.length > 0)

  const discLetter = computed(() => {
    const s = songTitle.value.trim() || current.value?.name.trim() || ''
    const ch = s.slice(0, 1)
    return ch ? ch.toUpperCase() : '♪'
  })
  const modeHint = computed(
    () => ({ 'loop-list': '列表循环', 'loop-one': '单曲循环', shuffle: '随机播放' })[mode.value],
  )

  /* ---------- 音频元数据（封面 / 歌名 / 歌手） ---------- */
  function applyMeta(info: CoverMeta | undefined) {
    const cur = current.value
    songTitle.value = info?.title || (cur ? stripExt(cur.name) : '')
    songArtist.value = info?.artist || (cur ? parseArtistFromName(cur.name) : '')
    coverUrl.value = info?.coverUrl || ''
  }

  async function loadMeta() {
    const t = current.value
    const empty: CoverMeta = { title: '', artist: '', coverUrl: '' }
    if (!t || !isAudio(t.ext)) {
      applyMeta(empty)
      return
    }
    const p = t.path
    if (metaCache.has(p)) {
      applyMeta(metaCache.get(p))
      return
    }
    const token = ++metaToken
    try {
      const raw = await apiReadAudioMeta(p)
      if (token !== metaToken || current.value?.path !== p) return // 竞态：忽略过期响应
      const f = raw.fields || {}
      const info: CoverMeta = {
        title: (f.title || '').trim(),
        artist: (f.artist || '').trim(),
        coverUrl: raw.cover?.base64
          ? `data:${raw.cover.mime || 'image/jpeg'};base64,${raw.cover.base64}`
          : '',
      }
      metaCache.set(p, info)
      applyMeta(info)
    } catch {
      metaCache.set(p, empty)
      if (token === metaToken && current.value?.path === p) applyMeta(empty)
    }
  }

  /* ---------- 载入 / 播放控制 ---------- */
  function applyTrack(t: FileItem | null) {
    currentTime.value = 0
    duration.value = 0
    playError.value = false
    const src = t ? fileUrl(t.path, 'file') : ''
    if (audio.src !== src) {
      if (src) {
        audio.src = src
        audio.load()
      } else {
        audio.removeAttribute('src')
        audio.load()
      }
    }
  }

  /**
   * 建立会话：由播放器页传入 播放列表 + 当前曲目。
   * 若与现有会话完全一致（同一列表、同一首）则直接采用现有状态，避免打断正在播放的音乐。
   */
  function playFrom(playlist: FileItem[], start: FileItem) {
    const items = playlist.length > 0 ? playlist : [start]
    const sameQueue =
      queue.value.length === items.length && items.every((f, i) => f.path === queue.value[i]?.path)
    if (sameQueue && current.value?.path === start.path) return // 相同会话：保留播放状态与进度
    // 全新会话：载入新曲目但不自动播放（交由用户点击），并暂停旧的播放
    playing.value = false
    audio.pause()
    queue.value = items
    const idx = items.findIndex((f) => f.path === start.path)
    index.value = idx >= 0 ? idx : 0
    applyTrack(current.value)
  }

  async function toggle() {
    if (!current.value) return
    if (audio.paused) {
      try {
        await audio.play()
      } catch {
        playing.value = false
      }
    } else {
      audio.pause()
    }
  }

  function playAt(i: number, force = false) {
    const n = queue.value.length
    if (!n) return
    const target = ((i % n) + n) % n
    const wasPlaying = playing.value
    index.value = target
    applyTrack(current.value)
    if (wasPlaying || force) {
      playing.value = true
      void audio.play().catch(() => {
        playing.value = false
      })
    }
  }

  function randomOther(): number {
    const n = queue.value.length
    if (n <= 1) return 0
    let i = index.value
    while (i === index.value) i = Math.floor(Math.random() * n)
    return i
  }

  /** 目标下标：随机模式下取不同随机项，否则顺序下一首 */
  function nextIndex(): number {
    return mode.value === 'shuffle' ? randomOther() : index.value + 1
  }

  function next() {
    playAt(nextIndex())
  }

  function prev() {
    if (mode.value === 'shuffle') playAt(randomOther())
    else playAt(index.value - 1)
  }

  function seekTo(seconds: number) {
    if (!current.value || !Number.isFinite(duration.value) || duration.value <= 0) return
    audio.currentTime = Math.min(Math.max(0, seconds), duration.value)
  }

  function seekRatio(r: number) {
    seekTo(r * duration.value)
  }

  function setVolume(v: number) {
    volume.value = Math.min(1, Math.max(0, v))
  }

  function cycleMode() {
    const order: PlayMode[] = ['loop-list', 'loop-one', 'shuffle']
    mode.value = order[(order.indexOf(mode.value) + 1) % order.length]
  }

  /** 停止播放并清空会话（迷你条 [x]） */
  function stop() {
    playing.value = false
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    queue.value = []
    index.value = 0
    currentTime.value = 0
    duration.value = 0
    playError.value = false
    songTitle.value = ''
    songArtist.value = ''
    coverUrl.value = ''
  }

  /* ---------- audio 事件 → 同步状态 ---------- */
  function onEnded() {
    if (mode.value === 'loop-one') {
      audio.currentTime = 0
      playing.value = true
      void audio.play().catch(() => {
        playing.value = false
      })
      return
    }
    if (queue.value.length > 1) {
      // 自动续播下一首
      playAt(nextIndex(), true)
    } else {
      audio.currentTime = 0
      playing.value = true
      void audio.play().catch(() => {
        playing.value = false
      })
    }
  }

  audio.addEventListener('play', () => {
    playing.value = true
  })
  audio.addEventListener('pause', () => {
    playing.value = false
  })
  audio.addEventListener('timeupdate', () => {
    currentTime.value = audio.currentTime
  })
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration)) duration.value = audio.duration
    audio.volume = volume.value
  })
  audio.addEventListener('ended', onEnded)
  audio.addEventListener('error', () => {
    playError.value = true
    if (queue.value.length > 1) next()
  })

  /* ---------- 副作用 ---------- */
  watch(volume, (v) => {
    audio.volume = v
    localStorage.setItem(VOLUME_KEY, String(v))
  })
  watch(
    () => current.value?.path,
    () => void loadMeta(),
  )

  return {
    queue,
    index,
    playing,
    currentTime,
    duration,
    volume,
    mode,
    playError,
    current,
    hasSession,
    songTitle,
    songArtist,
    coverUrl,
    discLetter,
    modeHint,
    playFrom,
    toggle,
    playAt,
    next,
    prev,
    seekTo,
    seekRatio,
    setVolume,
    cycleMode,
    stop,
  }
})
