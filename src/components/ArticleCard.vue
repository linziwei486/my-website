<script setup lang="ts">
import type { Article } from '../store/content'

defineProps<{ article: Article }>()

function formatDate(value: string): string {
  return value.replaceAll('-', ' / ')
}
</script>

<template>
  <RouterLink :to="`/articles/${article.slug}`" class="card item">
    <div class="item__head">
      <h3 class="item__title">{{ article.title }}</h3>
      <span class="arrow">↗</span>
    </div>
    <p class="item__summary">{{ article.summary }}</p>
    <div class="item__meta">
      <time class="date">{{ formatDate(article.date) }}</time>
      <span class="tags">
        <span v-for="tag in article.tags" :key="tag" class="tag">{{ tag }}</span>
      </span>
    </div>
  </RouterLink>
</template>

<style scoped>
.item {
  display: block;
  padding: 22px 24px;
  margin-bottom: 14px;
}

.item__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.item__title {
  font-size: 19px;
  font-weight: 700;
  color: var(--text);
}

.item:hover .item__title {
  color: var(--accent);
}

.arrow {
  color: var(--border-strong);
  font-size: 16px;
  transition: transform 0.18s ease, color 0.18s ease;
}

.item:hover .arrow {
  color: var(--accent);
  transform: translate(2px, -2px);
}

.item__summary {
  margin: 8px 0 14px;
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.7;
}

.item__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--text-muted);
  flex-wrap: wrap;
}

.date {
  font-family: var(--font-mono);
  font-size: 12px;
}

.tags {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}
</style>

