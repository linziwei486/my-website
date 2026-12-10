<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { content, loadContent } from '../store/content'
import { renderMarkdown } from '../utils/markdown'
import CommentSection from '../components/CommentSection.vue'

loadContent()

const route = useRoute()
const router = useRouter()

const article = computed(() => content.find(String(route.params.slug)))
const html = computed(() => renderMarkdown(article.value?.body))

/* ---------- 章节 ---------- */
const chapters = computed(() => article.value?.chapters ?? [])
const hasChapters = computed(() => chapters.value.length > 0)

const activeIndex = computed(() => {
  const raw = Number(route.query.c)
  if (!Number.isFinite(raw) || raw < 0) return 0
  return Math.min(Math.floor(raw), Math.max(0, chapters.value.length - 1))
})

const activeChapter = computed(() => chapters.value[activeIndex.value])
const chapterHtml = computed(() => renderMarkdown(activeChapter.value?.body))
const introHtml = computed(() => renderMarkdown(article.value?.body))

function goChapter(index: number): void {
  if (index < 0 || index >= chapters.value.length) return
  void router.replace({ query: { ...route.query, c: String(index) } })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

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

      <!-- 有章节：目录 + 当前章节 -->
      <div v-if="hasChapters" class="chapters">
        <aside class="chapters__nav">
          <div class="chapters__navTitle">目录 · {{ chapters.length }} 章</div>
          <button
            v-for="(ch, i) in chapters"
            :key="i"
            type="button"
            class="chapters__item"
            :class="{ 'is-active': i === activeIndex }"
            @click="goChapter(i)"
          >
            <span class="chapters__num">{{ i + 1 }}</span>
            <span class="chapters__name">{{ ch.title || `第 ${i + 1} 章` }}</span>
          </button>
        </aside>

        <div class="chapters__main">
          <div v-if="article.body" class="body prose-md intro" v-html="introHtml"></div>

          <article class="chapter">
            <h2 class="chapter__title">
              <span class="chapter__no">{{ activeIndex + 1 }}</span>
              {{ activeChapter?.title || `第 ${activeIndex + 1} 章` }}
            </h2>
            <div class="body prose-md" v-html="chapterHtml"></div>
          </article>

          <nav class="chapter__pager">
            <button type="button" class="btn" :disabled="activeIndex === 0" @click="goChapter(activeIndex - 1)">
              ← 上一章
            </button>
            <span class="chapter__pos">{{ activeIndex + 1 }} / {{ chapters.length }}</span>
            <button
              type="button"
              class="btn"
              :disabled="activeIndex >= chapters.length - 1"
              @click="goChapter(activeIndex + 1)"
            >
              下一章 →
            </button>
          </nav>
        </div>
      </div>

      <!-- 无章节：直接渲染正文 -->
      <div v-else class="body prose-md" v-html="html"></div>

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
/* ---------- 章节布局 ---------- */
.chapters {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
  margin-top: 8px;
}

.chapters__nav {
  position: sticky;
  top: 86px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
}

.chapters__navTitle {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 4px 8px 8px;
  border-bottom: 1px dashed var(--border-strong);
  margin-bottom: 6px;
}

.chapters__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  text-align: left;
  font-size: 13.5px;
  color: var(--text-muted);
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.chapters__item:hover {
  background: var(--accent-soft);
  color: var(--accent);
}

.chapters__item.is-active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 700;
}

.chapters__num {
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 11px;
  background: var(--border);
  color: var(--text-muted);
}

.chapters__item.is-active .chapters__num {
  background: var(--grad-accent);
  color: #fff;
}

.chapters__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chapter__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 24px;
  margin: 0 0 18px;
}

.chapter__no {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 14px;
  color: #fff;
  background: var(--grad-accent);
}

.intro {
  margin-bottom: 26px;
  padding-bottom: 20px;
  border-bottom: 1px dashed var(--border-strong);
}

.chapter__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px dashed var(--border-strong);
}

.chapter__pos {
  font-size: 13px;
  color: var(--text-muted);
}

.chapter__pager .btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 820px) {
  .chapters {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .chapters__nav {
    position: static;
    flex-direction: row;
    overflow-x: auto;
    gap: 6px;
    padding: 8px;
    scrollbar-width: none;
  }

  .chapters__nav::-webkit-scrollbar {
    display: none;
  }

  .chapters__navTitle {
    display: none;
  }

  .chapters__item {
    flex: 0 0 auto;
    padding: 7px 12px;
    border-radius: 999px;
    border: 1px solid var(--border);
    font-size: 12.5px;
  }

  .chapters__name {
    max-width: 120px;
  }
}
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

