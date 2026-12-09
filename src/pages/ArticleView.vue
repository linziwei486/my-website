<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { content, loadContent } from '../store/content'
import { renderMarkdown } from '../utils/markdown'
import CommentSection from '../components/CommentSection.vue'

loadContent()

const route = useRoute()

const article = computed(() => content.find(String(route.params.slug)))
const html = computed(() => renderMarkdown(article.value?.body))

const list = computed(() => content.articles.value)
const index = computed(() => list.value.findIndex((item) => item.slug === String(route.params.slug)))
const prev = computed(() => (index.value > 0 ? list.value[index.value - 1] : undefined))
const next = computed(() =>
  index.value >= 0 && index.value < list.value.length - 1 ? list.value[index.value + 1] : undefined,
)

function formatDate(value: string): string {
  return (value ?? '').replaceAll('-', ' / ')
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

      <img v-if="article.cover" :src="article.cover" :alt="article.title" class="cover" />

      <div class="body prose-md" v-html="html"></div>

      <CommentSection :slug="String(route.params.slug)" />

      <nav v-if="prev || next" class="pager" aria-label="文章导航">
        <RouterLink v-if="prev" :to="`/articles/${prev.slug}`" class="pager__item">
          <span class="pager__label">← 上一篇</span>
          <span class="pager__title">{{ prev.title }}</span>
        </RouterLink>
        <span v-else></span>
        <RouterLink v-if="next" :to="`/articles/${next.slug}`" class="pager__item pager__item--right">
          <span class="pager__label">下一篇 →</span>
          <span class="pager__title">{{ next.title }}</span>
        </RouterLink>
      </nav>
    </article>

    <div v-else class="missing">
      <div class="empty">
        <div class="empty__mark">✦</div>
        <h2>这篇还没有</h2>
        <p>文章正在路上，先回文章列表看看。</p>
        <RouterLink to="/articles" class="btn btn--primary missing__btn">回到文章列表</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.post {
  max-width: var(--max-prose);
  padding: 52px 0 72px;
}

.back {
  display: inline-block;
  margin-bottom: 26px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-muted);
}

.back:hover {
  color: var(--accent);
}

.post__head {
  margin-bottom: 24px;
}

.post__head h1 {
  font-size: 34px;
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

.cover {
  width: 100%;
  border-radius: var(--radius-lg);
  margin-bottom: 24px;
  border: 1px solid var(--border);
}

.body {
  padding: 28px 30px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.pager {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 40px;
}

.pager__item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 48%;
  padding: 14px 18px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  transition: border-color 0.15s ease, transform 0.15s ease;
}

.pager__item:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
  color: var(--text);
}

.pager__item--right {
  text-align: right;
  margin-left: auto;
}

.pager__label {
  font-size: 12px;
  color: var(--accent);
}

.pager__title {
  font-size: 15px;
  font-weight: 500;
}

.missing {
  padding: 88px 0;
  max-width: var(--max-prose);
}

.missing__btn {
  margin-top: 20px;
}

@media (max-width: 640px) {
  .post {
    padding: 36px 0 56px;
  }
  .post__head h1 {
    font-size: 27px;
  }
  .body {
    padding: 22px 20px;
  }
}
</style>
