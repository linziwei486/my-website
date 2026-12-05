<script setup lang="ts">
const planned = [
  {
    title: '3D 建模作品',
    status: '整理中',
    desc: '用 Blender 做的模型，之后会转成 glTF 放到网页里，可以直接拖动旋转查看。',
  },
  {
    title: '视频作品',
    status: '整理中',
    desc: '剪辑过的短片与练习，采用外链嵌入的方式，不占用网站流量。',
  },
  {
    title: '这个网站本身',
    status: '进行中',
    desc: 'Vue 3 + Vite + TypeScript 从零搭建，代码放在 GitHub 上，可以当作一个开源项目看。',
  },
]
</script>

<template>
  <div class="container">
    <section class="head">
      <h1>作品</h1>
      <p class="intro">
        这里会放我做出来的东西：建模、视频，以及这个网站本身。目前还在整理，先把位置留好。
      </p>
    </section>

    <section class="grid">
      <article v-for="item in planned" :key="item.title" class="item">
        <div class="item__top">
          <h2>{{ item.title }}</h2>
          <span class="tag">{{ item.status }}</span>
        </div>
        <p class="item__desc">{{ item.desc }}</p>
      </article>
    </section>

    <p class="hint">
      想先看文字？<RouterLink to="/articles">去文章区 →</RouterLink>
    </p>
  </div>
</template>

<style scoped>
.head {
  padding: 72px 0 32px;
  max-width: 640px;
}

.intro {
  margin-top: 12px;
  color: var(--text-muted);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  padding-bottom: 16px;
}

.item {
  padding: 24px;
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--bg);
  box-shadow: var(--shadow);
}

.item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.item__top h2 {
  font-size: 18px;
}

.item__desc {
  margin: 0;
  font-size: 15px;
  color: var(--text-muted);
  line-height: 1.7;
}

.hint {
  padding: 24px 0 72px;
  font-size: 14px;
  color: var(--text-muted);
}

@media (max-width: 640px) {
  .head {
    padding: 48px 0 24px;
  }
}
</style>
