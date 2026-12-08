<script setup lang="ts">
/** 概念 B：角色居中作背景，气泡沿她左侧围成半圆 */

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

/** 沿角色左侧围成 C 形半圆（角度 → 坐标，脚本里算好） */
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
    <span class="sparkle s4">✦</span>

    <!-- 角色背景 -->
    <div class="char">
      <div class="char__glow"></div>
      <picture>
        <source srcset="/img/portrait.webp" type="image/webp" />
        <img src="/img/portrait.png" alt="" class="char__img" />
      </picture>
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
  min-height: 600px;
  overflow: hidden;
}

/* ---------- 角色 ---------- */
.char {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-34%, -50%);
  height: 102%;
  aspect-ratio: 900 / 917;
  z-index: 1;
  pointer-events: none;
}

.char__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center bottom;
  filter: drop-shadow(0 30px 70px rgba(0, 0, 0, 0.55)) saturate(0.96) contrast(1.03);
}

.char__glow {
  position: absolute;
  left: 50%;
  top: 46%;
  width: 86%;
  height: 66%;
  transform: translate(-50%, -50%);
  background: radial-gradient(
    closest-side,
    rgba(255, 143, 190, 0.32),
    rgba(168, 151, 255, 0.16) 55%,
    transparent 76%
  );
  filter: blur(36px);
  z-index: -1;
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
  background: color-mix(in srgb, var(--surface) 62%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  box-shadow:
    0 14px 34px rgba(255, 92, 157, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(14px) saturate(150%);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  animation: float 7s ease-in-out infinite;
}

.bubble:hover {
  text-decoration: none;
  color: var(--accent);
  border-color: var(--accent);
  transform: scale(1.1);
  box-shadow:
    0 20px 44px rgba(255, 92, 157, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.5);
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

/* 大小错落 */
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

/* ---------- 装饰星点 ---------- */
.sparkle.s1 {
  top: 16%;
  left: 22%;
  font-size: 18px;
  animation-delay: 0.3s;
  z-index: 3;
}

.sparkle.s2 {
  top: 64%;
  left: 14%;
  font-size: 24px;
  animation-delay: 1.2s;
  z-index: 3;
}

.sparkle.s3 {
  top: 34%;
  left: 74%;
  font-size: 14px;
  animation-delay: 1.9s;
  z-index: 3;
}

.sparkle.s4 {
  bottom: 12%;
  left: 64%;
  font-size: 12px;
  animation-delay: 0.8s;
  z-index: 3;
}

/* ---------- 平板 / 手机 ---------- */
@media (max-width: 1024px) {
  .arc {
    left: 40%;
  }
}

@media (max-width: 820px) {
  .stage {
    height: auto;
    min-height: 0;
    padding: 0 0 32px;
    display: flex;
    flex-direction: column;
  }

  .char {
    position: relative;
    left: 0;
    top: 0;
    transform: none;
    height: 52svh;
    min-height: 320px;
    width: 100%;
    aspect-ratio: auto;
    margin-top: 8px;
  }

  .char__img {
    object-position: center top;
  }

  .char__glow {
    width: 70%;
    height: 60%;
  }

  .arc {
    position: static;
    width: auto;
    height: auto;
    margin: 24px 20px 0;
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

  .sparkle.s3,
  .sparkle.s4 {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bubble {
    animation: none;
  }
}
</style>


