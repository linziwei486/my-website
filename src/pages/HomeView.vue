<script setup lang="ts">
/** 白底版：角色原图直接铺（multiply 融合），气泡沿左侧围成半圆 */

interface Bubble {
  label: string
  to: string
  icon: string
}

const bubbles: Bubble[] = [
  { label: '首页', to: '/', icon: '✦' },
  { label: '文章', to: '/articles', icon: '✎' },
  { label: '作品', to: '/projects', icon: '◈' },
  { label: '关于', to: '/about', icon: '♡' },
  { label: 'GitHub', to: 'https://github.com/linziwei486', icon: '⌘' },
]

const RADIUS = 320
const START = 234
const STEP = -27

const placed = bubbles.map((b, i) => {
  const deg = START + STEP * i
  const rad = (deg * Math.PI) / 180
  return {
    ...b,
    x: Math.cos(rad) * RADIUS,
    y: Math.sin(rad) * RADIUS,
    delay: i * 0.45,
    external: b.to.startsWith('http'),
  }
})
</script>

<template>
  <section class="stage">
    <span class="sparkle s1">✦</span>
    <span class="sparkle s2">✦</span>
    <span class="sparkle s3">✦</span>

    <!-- 角色：白底原图，multiply 让背景融进白页面 -->
    <div class="char">
      <img src="/img/hero-crop.jpg" alt="" class="char__img" />
    </div>

    <!-- 气泡半圆 -->
    <nav class="arc" aria-label="站点导航">
      <template v-for="item in placed" :key="item.label">
        <a
          v-if="item.external"
          class="bubble"
          :href="item.to"
          target="_blank"
          rel="noopener"
          :style="{ left: item.x + 'px', top: item.y + 'px', animationDelay: item.delay + 's' }"
        >
          <span class="bubble__icon">{{ item.icon }}</span>
          <span class="bubble__label">{{ item.label }}</span>
        </a>
        <RouterLink
          v-else
          class="bubble"
          :to="item.to"
          :style="{ left: item.x + 'px', top: item.y + 'px', animationDelay: item.delay + 's' }"
        >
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
  background: #ffffff;
}

/* ---------- 角色 ---------- */
.char {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-44%, -50%);
  width: min(760px, 62vw);
  z-index: 1;
  pointer-events: none;
}

.char__img {
  display: block;
  width: 100%;
  height: auto;
  /* 提亮让浅灰背景冲到纯白，再正片叠底融进白页面 */
  filter: brightness(1.12) contrast(0.98) saturate(1.02);
  mix-blend-mode: multiply;
  /* 四周径向淡出，彻底消除矩形边界 */
  -webkit-mask-image: radial-gradient(58% 68% at 50% 46%, #000 42%, rgba(0,0,0,.55) 64%, transparent 86%);
  mask-image: radial-gradient(58% 68% at 50% 46%, #000 42%, rgba(0,0,0,.55) 64%, transparent 86%);
}

/* ---------- 气泡 ---------- */
.arc {
  position: absolute;
  left: 40%;
  top: 50%;
  width: 0;
  height: 0;
  z-index: 5;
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
  color: var(--text);
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(255, 92, 157, 0.38);
  box-shadow:
    0 14px 34px rgba(255, 92, 157, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(12px) saturate(150%);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  animation: float 7s ease-in-out infinite;
}

.bubble:hover {
  text-decoration: none;
  color: var(--accent);
  border-color: var(--accent);
  transform: scale(1.1);
  box-shadow:
    0 20px 44px rgba(255, 92, 157, 0.3),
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

.bubble:nth-child(5) {
  width: 84px;
  height: 84px;
  margin: -42px 0 0 -42px;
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

/* ---------- 星点装饰 ---------- */
.sparkle {
  color: var(--accent);
  opacity: 0.45;
}

.sparkle.s1 {
  top: 16%;
  left: 20%;
  font-size: 18px;
  animation-delay: 0.3s;
  z-index: 3;
}

.sparkle.s2 {
  top: 66%;
  left: 13%;
  font-size: 24px;
  animation-delay: 1.2s;
  z-index: 3;
}

.sparkle.s3 {
  top: 30%;
  left: 76%;
  font-size: 14px;
  animation-delay: 1.9s;
  z-index: 3;
}

/* ---------- 平板 / 手机 ---------- */
@media (max-width: 1024px) {
  .arc {
    left: 36%;
  }
}

@media (max-width: 820px) {
  .stage {
    height: auto;
    min-height: 0;
    padding: 0 0 28px;
    display: flex;
    flex-direction: column;
  }

  .char {
    position: relative;
    left: 0;
    top: 0;
    transform: none;
    width: 100%;
    margin-top: 4px;
  }

  .char__img {
    width: 118%;
    margin-left: -9%;
  }

  .arc {
    position: static;
    width: auto;
    height: auto;
    margin: 20px 20px 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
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
    letter-spacing: 0;
  }

  .sparkle.s3 {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bubble {
    animation: none;
  }
}
</style>


