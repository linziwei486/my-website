<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

/** 背景图原始比例（hero-shu.jpg） */
const IMG_W = 1800
const IMG_H = 1229

interface Bubble {
  label: string
  to: string
  icon: string
  /** 相对背景图的坐标（百分比） */
  x: number
  y: number
}

const bubbles: Bubble[] = [
  { label: '文章', to: '/articles', icon: '✎', x: 22, y: 30 },
  { label: '作品', to: '/projects', icon: '◈', x: 14.5, y: 44.5 },
  { label: '关于', to: '/about', icon: '♡', x: 13, y: 59.5 },
  { label: 'GitHub', to: 'https://github.com/linziwei486', icon: '⌘', x: 16.2, y: 73.6 },
]

/** 是否使用动态视频（尊重系统"减少动态效果"设置） */
const useVideo = ref(false)
/** 宽屏/高分屏用 1920 版本，其余用 1440，省流量 */
const videoSrc = ref('/img/hero-shu.webm')

const stage = ref<HTMLElement | null>(null)
/** 背景图 cover 之后在元素里的实际矩形（px） */
const art = ref({ left: 0, top: 0, width: 0, height: 0 })

function layout(): void {
  const el = stage.value
  if (!el) return
  const w = el.clientWidth
  const h = el.clientHeight
  if (!w || !h) return
  const scale = Math.max(w / IMG_W, h / IMG_H)
  const aw = IMG_W * scale
  const ah = IMG_H * scale
  art.value = { left: (w - aw) / 2, top: (h - ah) / 2, width: aw, height: ah }
}

let observer: ResizeObserver | null = null

onMounted(() => {
  // 系统开了"减少动态效果"就用静态图
  try {
    useVideo.value = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    useVideo.value = true
  }
  const dpr = window.devicePixelRatio || 1
  videoSrc.value =
    window.innerWidth >= 1600 || window.innerWidth * dpr >= 2400
      ? '/img/hero-shu-1920.webm'
      : '/img/hero-shu.webm'
  layout()
  if (stage.value && 'ResizeObserver' in window) {
    observer = new ResizeObserver(layout)
    observer.observe(stage.value)
  }
  window.addEventListener('resize', layout)
})

onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('resize', layout)
})

function pos(item: Bubble): Record<string, string> {
  return {
    left: `${art.value.left + (art.value.width * item.x) / 100}px`,
    top: `${art.value.top + (art.value.height * item.y) / 100}px`,
  }
}
</script>

<template>
  <section ref="stage" class="stage">
    <video
      v-if="useVideo"
      class="stage__art"
      :src="videoSrc"
      poster="/img/hero-shu.jpg"
      autoplay
      muted
      loop
      playsinline
      preload="auto"
    >

    </video>
    <img v-else class="stage__art" src="/img/hero-shu.jpg" alt="" />

    <nav class="arc" aria-label="站点导航">
      <template v-for="item in bubbles" :key="item.label">
        <a
          v-if="item.to.startsWith('http')"
          class="bubble"
          :href="item.to"
          target="_blank"
          rel="noopener"
          :style="pos(item)"
        >
          <span class="bubble__icon">{{ item.icon }}</span>
          <span class="bubble__label">{{ item.label }}</span>
        </a>
        <RouterLink v-else class="bubble" :to="item.to" :style="pos(item)">
          <span class="bubble__icon">{{ item.icon }}</span>
          <span class="bubble__label">{{ item.label }}</span>
        </RouterLink>
      </template>
    </nav>
  </section>
</template>

<style scoped>
.stage {
  position: relative;
  height: calc(100svh - 66px);
  min-height: 620px;
  overflow: hidden;
  background: #f7f3ee;
}

.stage__art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
  user-select: none;
  background: #f7f3ee;
}

/* 视频背景：去掉点击时的焦点框 */
video.stage__art {
  outline: none;
}

/* 气泡 */
.arc {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.bubble {
  position: absolute;
  width: 96px;
  height: 96px;
  margin: -48px 0 0 -48px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: #3a2f4a;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.94), rgba(255, 240, 247, 0.86));
  border: 1px solid rgba(255, 92, 157, 0.55);
  box-shadow:
    0 16px 36px rgba(90, 50, 70, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px) saturate(150%);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  animation: float 7s ease-in-out infinite;
  pointer-events: auto;
}

.bubble:hover {
  text-decoration: none;
  color: var(--accent);
  border-color: var(--accent);
  transform: scale(1.1);
  box-shadow:
    0 20px 44px rgba(255, 92, 157, 0.36),
    inset 0 1px 0 #fff;
}

.bubble__icon {
  font-size: 20px;
  line-height: 1;
  color: var(--accent);
}

.bubble__label {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.4px;
}

.bubble:nth-child(1) {
  width: 88px;
  height: 88px;
  margin: -44px 0 0 -44px;
}

.bubble:nth-child(3) {
  width: 106px;
  height: 106px;
  margin: -53px 0 0 -53px;
}

.bubble:nth-child(4) {
  width: 82px;
  height: 82px;
  margin: -41px 0 0 -41px;
}

@keyframes float {
  0%,
  100% {
    translate: 0 0;
  }
  50% {
    translate: 0 -10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bubble {
    animation: none;
  }
}

/* 手机：图在上，气泡横排 */
@media (max-width: 820px) {
  .stage {
    height: auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: #fff;
  }

  .stage__art {
    position: relative;
    height: 56svh;
    min-height: 300px;
    object-position: 60% center;
  }

  .arc {
    position: static;
    inset: auto;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    padding: 20px;
    pointer-events: auto;
  }

  .bubble,
  .bubble:nth-child(n) {
    position: static;
    margin: 0;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    animation: none;
  }

  .bubble__icon {
    font-size: 16px;
  }

  .bubble__label {
    font-size: 11px;
  }
}
</style>





