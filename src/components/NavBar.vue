<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
const ProfilePanel = defineAsyncComponent(() => import('./ProfilePanel.vue'))
import { content, loadContent } from '../store/content'

const open = ref(false)
const avatarUrl = computed(() => content.site.value.avatar || '/img/avatar.jpg')
const route = useRoute()

loadContent()

watch(
  () => route.fullPath,
  () => {
    closed()
  },
)

const links = [
  { to: '/', label: '首页' },
  { to: '/articles', label: '文章' },
  { to: '/projects', label: '作品' },
  { to: '/about', label: '关于' },
]

function closed() {
  open.value = false
}
</script>

<template>
  <header class="nav">
    <!-- 左上角：头像 + 名字，点击打开自我介绍 -->
    <button class="me" type="button" aria-label="查看自我介绍" @click="open = true">
      <span class="me__avatar">
        <img :src="avatarUrl" alt="" />
      </span>
      <span class="me__name">{{ content.site.value.title }}</span>
    </button>

    <nav class="links" aria-label="主导航">
      <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="link" active-class="is-active">
        {{ link.label }}
      </RouterLink>
      <a class="link link--ext" href="https://github.com/linziwei486" target="_blank" rel="noopener">GitHub</a>
    </nav>

    <ProfilePanel :open="open" @close="closed" />
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 30;
  height: 66px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  background: color-mix(in srgb, var(--bg) 86%, transparent);
  backdrop-filter: blur(12px) saturate(140%);
  border-bottom: 1px solid var(--border);
}

/* 头像入口 */
.me {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 4px 10px 4px 4px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease;
}

.me:hover {
  background: var(--accent-soft);
  border-color: rgba(255, 92, 157, 0.3);
}

.me__avatar {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  padding: 2px;
  border-radius: 50%;
  background: var(--grad-accent);
  box-shadow: 0 4px 14px rgba(255, 92, 157, 0.28);
  transition: transform 0.16s ease;
}

.me:hover .me__avatar {
  transform: scale(1.06);
}

.me__avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  background: #fff;
}

.me__name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.3px;
  background: var(--grad-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* 右侧导航 */
.links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.link {
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-muted);
  transition: color 0.15s ease, background 0.15s ease;
}

.link:hover {
  color: var(--accent);
  background: var(--accent-soft);
}

.link.is-active {
  color: var(--accent);
  background: var(--accent-soft);
  font-weight: 600;
}

.link--ext::after {
  content: ' ↗';
  font-size: 12px;
  opacity: 0.7;
}

@media (max-width: 640px) {
  .nav {
    padding: 0 12px;
    height: 60px;
  }

  .me__avatar {
    width: 34px;
    height: 34px;
    flex-basis: 34px;
  }

  .me__name {
    font-size: 14.5px;
  }

  .link {
    padding: 6px 9px;
    font-size: 13px;
  }

  .link--ext {
    display: none;
  }
}
</style>


