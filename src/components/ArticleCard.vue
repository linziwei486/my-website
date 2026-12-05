<script setup lang="ts">
import type { Article } from '../data/articles'

defineProps<{ article: Article }>()

function formatDate(value: string): string {
  return value.replaceAll('-', ' / ')
}
</script>

<template>
  <article class="card">
    <RouterLink :to="`/articles/${article.slug}`" class="card__title">
      {{ article.title }}
    </RouterLink>
    <p class="card__summary">{{ article.summary }}</p>
    <div class="card__meta">
      <time class="date">{{ formatDate(article.date) }}</time>
      <span class="tags">
        <span v-for="tag in article.tags" :key="tag" class="tag">{{ tag }}</span>
      </span>
    </div>
  </article>
</template>

<style scoped>
.card {
  padding: 24px 0;
  border-bottom: 1px solid var(--border);
}

.card:first-of-type {
  border-top: 1px solid var(--border);
}

.card__title {
  display: inline-block;
  font-size: 20px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: -0.2px;
}

.card__title:hover {
  color: var(--accent);
  text-decoration: none;
}

.card__summary {
  margin: 8px 0 12px;
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1.7;
}

.card__meta {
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
