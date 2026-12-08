<script setup lang="ts">
import { computed } from 'vue'
import ArticleCard from '../components/ArticleCard.vue'
import { content, loadContent } from '../store/content'

loadContent()

const latest = computed(() => content.latest(3))
const site = content.site

/** 气泡：沿半圆弧排布（在脚本里算好坐标，避免依赖 CSS 三角函数） */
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
]

const RADIUS = 200
const START = 158
const STEP = -34
const ORIGIN_X = 258
const ORIGIN_Y = -18

const placed = [
  ...bubbles.map((b, i) => {
    const deg = START + STEP * i
    const rad = (deg * Math.PI) / 180
    return { ...b, x: ORIGIN_X + Math.cos(rad) * RADIUS, y: ORIGIN_Y + Math.sin(rad) * RADIUS, delay: i * 0.4 }
  }),
  (() => {
    const deg = START + STEP * 4
    const rad = (deg * Math.PI) / 180
    return {
      label: 'GitHub',
      to: 'https://github.com/linziwei486',
      icon: '⌘',
      x: ORIGIN_X + Math.cos(rad) * RADIUS,
      y: ORIGIN_Y + Math.sin(rad) * RADIUS,
      delay: 1.6,
    }
  })(),
]
</script>

<template>
  <div class="container">
    <section class="hero">
      <span class="sparkle s1">✦</span>
      <span class="sparkle s2">✦</span>
      <span class="sparkle s3">✦</span>

      <div class="hero__text">
        <p class="eyebrow">✦ 大一计算机学生 · 前端学习中</p>
        <h1 class="title">{{ site.title }}<span class="title__dot">.</span></h1>
        <p class="lede">{{ site.tagline }}</p>
      </div>

      <!-- 右侧人物卡片 -->
      <div class="portrait">
        <div class="portrait__img"></div>
        <div class="portrait__glow"></div>
      </div>

      <!-- 左侧半圆气泡 -->
      <nav class="arc" aria-label="站点导航">
        <template v-for="item in placed" :key="item.label">
          <a
            v-if="item.to.startsWith('http')"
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

    <section class="section latest">
      <div class="section-head">
        <h2>最新文章</h2>
        <RouterLink to="/articles" class="more">全部文章 →</RouterLink>
      </div>

      <template v-if="latest.length">
        <ArticleCard v-for="item in latest" :key="item.slug" :article="item" />
      </template>
      <RouterLink v-else to="/articles" class="card empty">
        <div class="empty__mark">✦</div>
        <h2>文章区已经准备好了</h2>
        <p>第一篇还在路上，先去文章页看看长什么样。</p>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  padding: 64px 0 24px;
  overflow: clip;
}

/* ---------- 左侧文字 ---------- */
.hero__text {
  position: relative;
  z-index: 2;
  max-width: 480px;
}

.eyebrow {
  margin: 0 0 14px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1.5px;
  color: var(--accent);
}

.title {
  font-size: 54px;
  font-weight: 800;
  letter-spacing: -1px;
  margin-bottom: 18px;
  background: var(--grad-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.title__dot {
  color: var(--accent-2);
  -webkit-text-fill-color: var(--accent-2);
}

.lede {
  font-size: 18px;
  line-height: 1.85;
  color: var(--text-muted);
  margin: 0;
  max-width: 430px;
}

/* ---------- 右侧人物 ---------- */
.portrait {
  position: absolute;
  top: 8px;
  right: -8px;
  width: 392px;
  height: 528px;
  z-index: 1;
  pointer-events: none;
}

.portrait__img {
  position: absolute;
  inset: 0;
  background: url('/img/portrait.jpg') center 8% / cover no-repeat;
  border-radius: 26px;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  box-shadow:
    0 30px 70px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.06) inset;
  transform: rotate(-1.5deg);
  overflow: hidden;
}

/* 底部渐隐，让卡片和页面融合 */
.portrait__img::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 42%;
  background: linear-gradient(to bottom, transparent, color-mix(in srgb, var(--bg) 92%, transparent));
}

.portrait__glow {
  position: absolute;
  inset: 8% -12% -6% -12%;
  background: var(--grad-accent);
  filter: blur(70px);
  opacity: 0.28;
  z-index: -1;
}

/* ---------- 半圆气泡 ---------- */
.arc {
  position: relative;
  height: 250px;
  margin-top: 18px;
  z-index: 3;
}

.bubble {
  position: absolute;
  width: 92px;
  height: 92px;
  margin: -46px 0 0 -46px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  color: var(--text);
  background: color-mix(in srgb, var(--surface) 72%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 34%, transparent);
  box-shadow:
    0 12px 28px rgba(255, 92, 157, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(12px) saturate(140%);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
  animation: float 6.5s ease-in-out infinite;
}

.bubble:hover {
  text-decoration: none;
  color: var(--accent);
  border-color: var(--accent);
  transform: scale(1.1);
  box-shadow:
    0 18px 40px rgba(255, 92, 157, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.5);
}

.bubble__icon {
  font-size: 19px;
  line-height: 1;
  color: var(--accent);
}

.bubble__label {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.4px;
}

/* 大小错落 */
.bubble:nth-child(2) {
  width: 100px;
  height: 100px;
  margin: -50px 0 0 -50px;
}

.bubble:nth-child(3) {
  width: 108px;
  height: 108px;
  margin: -54px 0 0 -54px;
}

.bubble:nth-child(4) {
  width: 96px;
  height: 96px;
  margin: -48px 0 0 -48px;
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
    translate: 0 -9px;
  }
}

/* ---------- 装饰 ---------- */
.sparkle.s1 {
  top: 40px;
  left: 480px;
  font-size: 16px;
  animation-delay: 0.2s;
}

.sparkle.s2 {
  top: 210px;
  left: 620px;
  font-size: 24px;
  animation-delay: 1.1s;
}

.sparkle.s3 {
  bottom: 60px;
  left: 330px;
  font-size: 12px;
  animation-delay: 1.9s;
}

/* ---------- 最新文章 ---------- */
.latest {
  padding-top: 24px;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.section-head h2::before {
  content: '✦';
  margin-right: 8px;
  font-size: 15px;
  color: var(--accent);
  vertical-align: 2px;
}

.more {
  font-size: 14px;
  color: var(--text-muted);
  font-weight: 500;
}

.more:hover {
  color: var(--accent);
}

.empty {
  display: block;
  text-align: center;
  padding: 48px 24px;
  border-style: dashed;
}

.empty:hover {
  text-decoration: none;
  border-color: var(--accent);
}

.empty__mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin-bottom: 14px;
  border-radius: 50%;
  font-size: 22px;
  color: #fff;
  background: var(--grad-accent);
  box-shadow: 0 8px 20px rgba(255, 92, 157, 0.3);
}

.empty h2 {
  font-size: 19px;
  margin-bottom: 6px;
}

.empty p {
  color: var(--text-muted);
  font-size: 15px;
}

/* ---------- 平板 / 手机 ---------- */
@media (max-width: 1024px) {
  .portrait {
    width: 320px;
    height: 450px;
    top: -16px;
    right: -16px;
  }

  .title {
    font-size: 44px;
  }
}

@media (max-width: 820px) {
  .hero {
    padding-top: 40px;
  }

  /* 手机上人物放最上面，气泡横排 */
  .portrait {
    position: relative;
    top: 0;
    right: 0;
    width: 100%;
    height: 380px;
    margin-bottom: 20px;
  }

  .portrait__img {
    background-position: center 6%;
  }

  .portrait__glow {
    display: none;
  }

  .hero__text {
    max-width: 100%;
  }

  .title {
    font-size: 36px;
  }

  .lede {
    font-size: 16px;
  }

  .lede {
    max-width: 100%;
  }

  .arc {
    height: auto;
    margin-top: 22px;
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

  .bubble:hover {
    transform: scale(1.06);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bubble {
    animation: none;
  }
}
</style>




