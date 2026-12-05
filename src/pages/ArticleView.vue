<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { articles, findArticle } from '../data/articles'

const route = useRoute()

const article = computed(() => findArticle(String(route.params.slug)))

const sorted = [...articles].sort((a, b) => (a.date < b.date ? 1 : -1))
const index = computed(() => sorted.findIndex((item) => item.slug === String(route.params.slug)))
const prev = computed(() => (index.value > 0 ? sorted[index.value - 1] : undefined))
const next = computed(() =>
  index.value >= 0 && index.value < sorted.length - 1 ? sorted[index.value + 1] : undefined,
)

function formatDate(value: string): string {
  return value.replaceAll('-', ' / ')
}
</script>

<template>
  <div class="container">
    <article v-if="article" class="post">
      <RouterLink to="/articles" class="back">← 返回文章</RouterLink>

      <header class="post__head">
        <h1>{{ article.title }}</h1>
        <div class="meta">
          <time class="date">{{ formatDate(article.date) }}</time>
          <span class="tags">
            <span v-for="tag in article.tags" :key="tag" class="tag">{{ tag }}</span>
          </span>
        </div>
      </header>

      <div class="body">
        <p v-for="(paragraph, i) in article.body" :key="i">{{ paragraph }}</p>
        <p class="note">正文目前是占位数据，下一步会改为读取 Markdown 文件。</p>
      </div>

      <nav class="pager" aria-label="文章导航">
        <RouterLink v-if="prev" :to="`/articles/${prev.slug}`" class="pager__item">
          <span class="pager__label">上一篇</span>
          <span class="pager__title">{{ prev.title }}</span>
        </RouterLink>
        <span v-else></span>
        <RouterLink v-if="next" :to="`/articles/${next.slug}`" class="pager__item pager__item--right">
          <span class="pager__label">下一篇</span>
          <span class="pager__title">{{ next.title }}</span>
        </RouterLink>
      </nav>
    </article>

    <div v-else class="missing">
      <h1>没有这篇文章</h1>
      <p class="hint">链接可能已经失效，或者文章还在写。</p>
      <RouterLink to="/articles" class="btn">回到文章列表</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.post {
  max-width: var(--max-prose);
  padding: 56px 0 72px;
}

.back {
  font-size: 14px;
  color: var(--text-muted);
  display: inline-block;
  margin-bottom: 24px;
}

.back:hover {
  color: var(--accent);
  text-decoration: none;
}

.post__head {
  margin-bottom: 32px;
}

.post__head h1 {
  margin-bottom: 16px;
}

.meta {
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
}

.body p {
  font-size: 17px;
  line-height: 1.85;
}

.note {
  margin-top: 24px;
  padding: 12px 16px;
  border-left: 2px solid var(--border);
  color: var(--text-muted);
  font-size: 14px;
}

.pager {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 56px;
  padding-top: 24px;
  border-top: 1px solid var(--border);
}

.pager__item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 48%;
  color: var(--text);
}

.pager__item:hover {
  text-decoration: none;
  color: var(--accent);
}

.pager__item--right {
  text-align: right;
  margin-left: auto;
}

.pager__label {
  font-size: 12px;
  color: var(--text-muted);
}

.pager__title {
  font-size: 15px;
}

.missing {
  padding: 96px 0;
  max-width: var(--max-prose);
}

.hint {
  color: var(--text-muted);
  margin: 12px 0 24px;
}
</style>
