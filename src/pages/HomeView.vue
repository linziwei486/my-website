<script setup lang="ts">
import { computed } from 'vue'
import ArticleCard from '../components/ArticleCard.vue'
import { content, loadContent } from '../store/content'

loadContent()

const latest = computed(() => content.latest(3))
const site = content.site
const chips = ['Vue 3', 'TypeScript', 'Blender']
</script>

<template>
  <div class="container">
    <section class="hero">
      <div class="hero__bg"></div>
      <span class="sparkle s1">✦</span>
      <span class="sparkle s2">✦</span>
      <span class="sparkle s3">✦</span>
      <div class="blob"></div>

      <p class="eyebrow">✦ 大一计算机学生 · 前端学习中</p>
      <h1 class="title">{{ site.title }}<span class="title__dot">.</span></h1>
      <p class="lede">{{ site.tagline }}</p>

      <div class="chips">
        <span v-for="chip in chips" :key="chip" class="chip">{{ chip }}</span>
      </div>

      <div class="actions">
        <RouterLink to="/articles" class="btn btn--primary">读文章</RouterLink>
        <RouterLink to="/about" class="btn">关于我</RouterLink>
      </div>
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
  padding: 88px 0 40px;
  max-width: 660px;
}

/* 背景立绘：低透明度 + 四周径向淡出，避免出现硬边 */
.hero__bg {
  position: absolute;
  inset: -80px -50vw 0 -50vw;
  background: url('/img/hero-bg.jpg') 58% 14% / cover no-repeat;
  opacity: 0.26;
  filter: saturate(0.92) contrast(1.02);
  -webkit-mask-image: radial-gradient(62% 78% at 82% 30%, #000 18%, rgba(0, 0, 0, 0.5) 46%, transparent 72%);
  mask-image: radial-gradient(62% 78% at 82% 30%, #000 18%, rgba(0, 0, 0, 0.5) 46%, transparent 72%);
  pointer-events: none;
  z-index: -1;
}

@media (prefers-color-scheme: light) {
  .hero__bg {
    opacity: 0.18;
  }
}

@media (max-width: 900px) {
  .hero__bg {
    inset: -40px -24px 0 -24px;
    background-position: center 15%;
    opacity: 0.22;
  }
}

.blob {
  position: absolute;
  top: -40px;
  left: -60px;
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: var(--grad-accent);
  filter: blur(80px);
  opacity: 0.18;
  z-index: -1;
  pointer-events: none;
}

.sparkle.s1 {
  top: 40px;
  right: 18%;
  font-size: 18px;
  animation-delay: 0.2s;
}

.sparkle.s2 {
  top: 120px;
  right: 4%;
  font-size: 26px;
  animation-delay: 1.1s;
}

.sparkle.s3 {
  bottom: 30px;
  right: 28%;
  font-size: 12px;
  animation-delay: 1.9s;
}

.eyebrow {
  margin: 0 0 14px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1.5px;
  color: var(--accent);
}

.title {
  font-size: 52px;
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
  margin-bottom: 22px;
}

.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 30px;
}

.chip {
  padding: 4px 13px;
  border-radius: var(--radius-btn);
  font-size: 13px;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--surface);
  border: 1px solid var(--border);
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.latest {
  padding-top: 36px;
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

@media (max-width: 640px) {
  .hero {
    padding: 56px 0 40px;
  }
  .title {
    font-size: 40px;
  }
  .lede {
    font-size: 17px;
  }
}
</style>

