<script setup lang="ts">
import ArticleCard from '../components/ArticleCard.vue'
import { articles } from '../data/articles'

const sorted = [...articles].sort((a, b) => (a.date < b.date ? 1 : -1))
</script>

<template>
  <div class="container">
    <section class="head">
      <h1>文章</h1>
      <p class="count">
        <template v-if="sorted.length">共 {{ sorted.length }} 篇 · 按时间倒序</template>
        <template v-else>这里会放我写的东西</template>
      </p>
    </section>

    <section class="list">
      <article v-for="item in sorted" :key="item.slug">
        <ArticleCard :article="item" />
      </article>

      <div v-if="!sorted.length" class="empty">
        <div class="empty__mark">✦</div>
        <h2>还没有文章</h2>
        <p>内容还在准备中，很快就会有第一篇。</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.head {
  padding: 72px 0 20px;
}

.head h1::after {
  content: '';
  display: block;
  width: 56px;
  height: 4px;
  margin-top: 14px;
  border-radius: 4px;
  background: var(--grad-accent);
}

.count {
  margin: 14px 0 0;
  font-size: 14px;
  color: var(--text-muted);
}

.list {
  padding-bottom: 72px;
  max-width: var(--max-prose);
}

@media (max-width: 640px) {
  .head {
    padding: 48px 0 16px;
  }
}
</style>
