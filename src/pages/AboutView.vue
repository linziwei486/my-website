<script setup lang="ts">
import { computed } from 'vue'
import { content, loadContent } from '../store/content'
import { renderMarkdown } from '../utils/markdown'

loadContent()

const site = content.site
const aboutHtml = computed(() => renderMarkdown(site.value.about))

const DEFAULT_SKILLS = [
  'HTML / CSS',
  'Vue 3 + Vite',
  'TypeScript（在学）',
  'Git / GitHub',
  'Node.js 基础',
  'Blender 建模（在学）',
]

const DEFAULT_FACTS = [
  { label: '学校', value: '大一在读，计算机专业' },
  { label: '方向', value: '前端为主，向全栈探索' },
  { label: '工具', value: 'VS Code · Git · Vercel · Notion' },
]

const skills = computed(() =>
  site.value.tags && site.value.tags.length ? site.value.tags : DEFAULT_SKILLS,
)
const facts = computed(() =>
  site.value.facts && site.value.facts.length ? site.value.facts : DEFAULT_FACTS,
)
</script>

<template>
  <div class="container">
    <section class="head">
      <h1>{{ site.aboutTitle || "关于我" }}</h1>
      <p class="sub">{{ site.aboutSubtitle || "✦ 一个还在长大的前端新人" }}</p>
    </section>

    <section v-if="site.about" class="intro prose-md" v-html="aboutHtml"></section>

    <section class="block">
      <h2>在用的技术</h2>
      <ul class="skills">
        <li v-for="skill in skills" :key="skill" class="tag">{{ skill }}</li>
      </ul>
    </section>

    <section class="block">
      <h2>简单情况</h2>
      <dl class="facts">
        <div v-for="fact in facts" :key="fact.label" class="fact">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>
    </section>

    <section class="block">
      <h2>联系方式</h2>
      <p class="contact">
        <a :href="`mailto:${site.email}`">{{ site.email }}</a>
        <span class="dot">✦</span>
        <a :href="site.github" target="_blank" rel="noopener">GitHub</a>
      </p>
    </section>
  </div>
</template>

<style scoped>
.head {
  padding: 72px 0 26px;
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

.sub {
  margin: 16px 0 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: var(--accent);
}

.intro {
  max-width: var(--max-prose);
  padding: 26px 28px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  margin-bottom: 8px;
}

.block {
  padding: 40px 0;
  border-top: 1px dashed var(--border-strong);
  margin-top: 24px;
}

.block:first-of-type {
  border-top: none;
}

.block h2 {
  font-size: 18px;
  margin-bottom: 16px;
}

.block h2::before {
  content: '✦';
  margin-right: 8px;
  font-size: 13px;
  color: var(--accent);
  vertical-align: 2px;
}

.skills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.facts {
  margin: 0;
  display: grid;
  gap: 12px;
  max-width: 560px;
}

.fact {
  display: grid;
  grid-template-columns: 88px 1fr;
  gap: 12px;
  font-size: 15px;
}

.fact dt {
  color: var(--text-muted);
}

.fact dd {
  margin: 0;
}

.contact {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.dot {
  color: var(--border-strong);
  font-size: 10px;
}

section:last-of-type {
  padding-bottom: 72px;
}

@media (max-width: 640px) {
  .head {
    padding: 48px 0 18px;
  }
  .intro {
    padding: 20px;
  }
}
</style>

