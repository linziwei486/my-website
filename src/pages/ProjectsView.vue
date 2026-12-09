<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { authed, checkSession, login } from '../store/session'

const planned = [
  {
    icon: '◈',
    title: '3D 建模作品',
    status: '整理中',
    desc: '用 Blender 做的模型，之后会转成 glTF 放到网页里，可以直接拖动旋转查看。',
  },
  {
    icon: '▷',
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

const password = ref('')
const error = ref('')
const busy = ref(false)

onMounted(() => void checkSession())

async function submit(): Promise<void> {
  if (busy.value) return
  error.value = ''
  busy.value = true
  const res = await login(password.value)
  busy.value = false
  if (!res.ok) {
    error.value = res.error ?? '密码不对'
    return
  }
  password.value = ''
}
</script>

<template>
  <div class="container">
    <!-- 已登录：正常显示 -->
    <template v-if="authed">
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
    </template>

    <!-- 未登录：上锁 -->
    <section v-else class="lock">
      <div class="lock__icon">🔒</div>
      <h1>作品区仅开发者可见</h1>
      <p class="lock__sub">输入密码后可以查看这里的作品内容。</p>

      <form class="lock__form" @submit.prevent="submit">
        <input
          v-model="password"
          class="lock__input"
          type="password"
          placeholder="输入开发者密码"
          autocomplete="current-password"
          aria-label="密码"
        />
        <button class="btn btn--primary" type="submit" :disabled="busy">
          {{ busy ? '验证中…' : '解锁' }}
        </button>
      </form>

      <p v-if="error" class="lock__error">{{ error }}</p>

      <RouterLink to="/" class="lock__back">← 回到首页</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.head {
  padding: 56px 0 28px;
}

.head h1 {
  font-size: 40px;
  margin-bottom: 12px;
}

.intro {
  font-size: 16px;
  color: var(--text-muted);
  max-width: 620px;
  line-height: 1.85;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.item__icon {
  font-size: 18px;
  color: var(--accent);
}

.item h2 {
  font-size: 19px;
  margin-bottom: 8px;
}

.item__desc {
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--text-muted);
  margin: 0;
}

.hint {
  margin-top: 28px;
  font-size: 14px;
  color: var(--text-muted);
}

.hint a {
  color: var(--accent);
}

/* 上锁页 */
.lock {
  min-height: calc(100svh - 66px - 120px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 0;
}

.lock__icon {
  font-size: 34px;
  margin-bottom: 14px;
  opacity: 0.85;
}

.lock h1 {
  font-size: 26px;
  margin-bottom: 8px;
}

.lock__sub {
  font-size: 14.5px;
  color: var(--text-muted);
  margin: 0 0 22px;
}

.lock__form {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.lock__input {
  width: 240px;
  padding: 11px 16px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: #fff;
  font-size: 14px;
  font-family: inherit;
  color: var(--text);
}

.lock__input:focus {
  outline: none;
  border-color: var(--accent);
}

.lock__error {
  margin: 14px 0 0;
  font-size: 13px;
  color: #e5484d;
}

.lock__back {
  margin-top: 26px;
  font-size: 13.5px;
  color: var(--text-muted);
}

.lock__back:hover {
  color: var(--accent);
}
</style>
