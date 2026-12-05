<script setup lang="ts">
const skills = [
  'HTML / CSS',
  'Vue 3 + Vite',
  'TypeScript（在学）',
  'Git / GitHub',
  'Node.js 基础',
  'Blender 建模（在学）',
]

const facts = [
  { label: '学校', value: '大一在读，计算机专业' },
  { label: '方向', value: '前端为主，向全栈探索' },
  { label: '工具', value: 'VS Code · Git · Vercel · Notion' },
]
</script>

<template>
  <div class="container">
    <section class="head">
      <h1>关于我</h1>
    </section>

    <section class="prose body">
      <p>
        我是林梓唯，计算机专业大一学生。喜欢把学到的东西做成能看见的东西，所以开始搭这个网站。
      </p>
      <p>
        网站最初想用现成模板省事，后来发现「改别人的」比「自己写」更难，于是从零重做：
        自己买域名、装环境、写代码、部署上线。这个过程写进了
        <RouterLink to="/articles">文章</RouterLink> 里，算是给自己的学习留档。
      </p>
      <p>
        接下来想做的事：把文章系统换成 Markdown、给作品区接入 3D 模型、把界面再收拾干净一点。
      </p>
    </section>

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
        <a href="mailto:914338695@qq.com">914338695@qq.com</a>
        <span class="dot">·</span>
        <a href="https://github.com/linziwei486" target="_blank" rel="noopener">GitHub</a>
      </p>
    </section>
  </div>
</template>

<style scoped>
.head {
  padding: 72px 0 24px;
}

.body p {
  font-size: 17px;
  line-height: 1.85;
  color: var(--text);
}

.block {
  padding: 40px 0;
  border-top: 1px solid var(--border);
}

.block h2 {
  font-size: 18px;
  margin-bottom: 16px;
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
  gap: 8px;
  flex-wrap: wrap;
}

.dot {
  color: var(--border);
}

section:last-of-type {
  padding-bottom: 72px;
}

@media (max-width: 640px) {
  .head {
    padding: 48px 0 16px;
  }
}
</style>
