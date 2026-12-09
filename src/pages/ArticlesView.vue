<script setup lang="ts">
import { computed } from 'vue'
import ArticleCard from '../components/ArticleCard.vue'
import { content, loadContent } from '../store/content'

loadContent()

const list = computed(() => content.articles.value)
</script>

<template>
  <div class="container">
    <section class="head">
      <h1>{{ content.site.value.articlesTitle || "文章" }}</h1>
      <p class="count">
        <template v-if="list.length">共 {{ list.length }} 篇 · 按时间倒序</template>
        <template v-else>这里会放我写的东西</template>
      </p>
    </section>

    <section class="list">
      <div v-for="item in list" :key="item.slug">
        <ArticleCard :article="item" />
      </div>

      <div v-if="!list.length" class="empty">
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

