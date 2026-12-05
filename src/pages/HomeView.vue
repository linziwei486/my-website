<script setup lang="ts">
import ArticleCard from '../components/ArticleCard.vue'
import { latestArticles } from '../data/articles'

const latest = latestArticles(3)
</script>

<template>
  <div class="container">
    <section class="hero">
      <p class="eyebrow">大一计算机学生</p>
      <h1>林梓唯</h1>
      <p class="lede">
        在搭自己的网站。这里记录我的学习、项目，和一些还没想明白的好奇心。
      </p>
      <div class="actions">
        <RouterLink to="/articles" class="btn btn--primary">读文章</RouterLink>
        <RouterLink to="/about" class="btn">关于我</RouterLink>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>最新文章</h2>
        <RouterLink to="/articles" class="more">全部文章 →</RouterLink>
      </div>
      <ArticleCard v-for="item in latest" :key="item.slug" :article="item" />
    </section>
  </div>
</template>

<style scoped>
.hero {
  padding: 96px 0 72px;
  max-width: 640px;
}

.eyebrow {
  margin: 0 0 16px;
  font-size: 13px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: var(--text-muted);
}

.hero h1 {
  font-size: 44px;
  margin-bottom: 20px;
}

.lede {
  font-size: 18px;
  line-height: 1.8;
  color: var(--text-muted);
  margin-bottom: 32px;
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.more {
  font-size: 14px;
  color: var(--text-muted);
}

.more:hover {
  color: var(--accent);
  text-decoration: none;
}

@media (max-width: 640px) {
  .hero {
    padding: 56px 0 40px;
  }
  .hero h1 {
    font-size: 34px;
  }
  .lede {
    font-size: 17px;
  }
}
</style>
