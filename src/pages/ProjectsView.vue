<script setup lang="ts">
const planned = [
  {
    icon: '◈',
    title: '3D 建模作品',
    status: '整理中',
    desc: '用 Blender 做的模型，之后会转成 glTF 放到网页里，可以直接拖动旋转查看。',
  },
  {
    icon: '▶',
    title: '视频作品',
    status: '整理中',
    desc: '剪辑过的短片与练习，采用外链嵌入的方式，不占用网站流量。',
  },
  {
    icon: '✦',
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
      <article v-for="item in planned" :key="item.title" class="card item">
        <div class="item__top">
          <span class="item__icon">{{ item.icon }}</span>
          <span class="tag">{{ item.status }}</span>
        </div>
        <h2>{{ item.title }}</h2>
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
  padding: 72px 0 30px;
  max-width: 660px;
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

.intro {
  margin: 16px 0 0;
  color: var(--text-muted);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.item {
  padding: 24px;
}

.item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  font-size: 16px;
  color: #fff;
  background: var(--grad-accent);
  box-shadow: 0 6px 16px rgba(255, 92, 157, 0.28);
}

.item h2 {
  font-size: 18px;
  margin-bottom: 8px;
}

.item__desc {
  margin: 0;
  font-size: 15px;
  color: var(--text-muted);
  line-height: 1.7;
}

.hint {
  padding: 28px 0 72px;
  font-size: 14px;
  color: var(--text-muted);
}

@media (max-width: 640px) {
  .head {
    padding: 48px 0 22px;
  }
}
</style>
