<script setup lang="ts">
import ArticleCard from '../components/ArticleCard.vue'
import { articles } from '../data/articles'

const sorted = [...articles].sort((a, b) => (a.date < b.date ? 1 : -1))
</script>

<template>
  <div class="container">
    <section class="head">
      <h1>文章</h1>
      <p class="count">共 {{ sorted.length }} 篇 · 按时间倒序</p>
    </section>

    <section class="list">
      <ArticleCard v-for="item in sorted" :key="item.slug" :article="item" />
    </section>
  </div>
</template>

<style scoped>
.head {
  padding: 72px 0 24px;
}

.count {
  margin: 8px 0 0;
  font-size: 14px;
  color: var(--text-muted);
}

.list {
  padding-bottom: 64px;
  max-width: var(--max-prose);
}

@media (max-width: 640px) {
  .head {
    padding: 48px 0 16px;
  }
}
</style>
