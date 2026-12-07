<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const open = ref(false)
const route = useRoute()

watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)

const links = [
  { to: '/', label: '首页' },
  { to: '/articles', label: '文章' },
  { to: '/projects', label: '作品' },
  { to: '/about', label: '关于' },
]
</script>

<template>
  <header class="nav">
    <div class="container nav__inner">
      <RouterLink to="/" class="brand">
        <span class="brand__mark">✦</span>
        <span class="brand__text">林梓唯</span>
      </RouterLink>

      <nav class="links" :class="{ 'links--open': open }" aria-label="主导航">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="link"
          active-class="is-active"
        >
          {{ link.label }}
        </RouterLink>
        <a
          class="link link--ext"
          href="https://github.com/linziwei486"
          target="_blank"
          rel="noopener"
        >
          GitHub
        </a>
      </nav>

      <button
        class="burger"
        type="button"
        :aria-expanded="open"
        aria-label="打开菜单"
        @click="open = !open"
      >
        <span></span>
        <span></span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 20;
  background: color-mix(in srgb, var(--bg) 80%, transparent);
  backdrop-filter: blur(12px) saturate(140%);
  border-bottom: 1px solid var(--border);
}

.nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 66px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.brand__mark {
  font-size: 15px;
  color: var(--accent);
  animation: twinkle 3.2s ease-in-out infinite;
}

.brand__text {
  background: var(--grad-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.brand:hover .brand__text {
  opacity: 0.85;
}

.links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.link {
  padding: 7px 14px;
  border-radius: var(--radius-btn);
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

.burger {
  display: none;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  background: var(--surface);
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
}

.burger span {
  display: block;
  width: 16px;
  height: 1.5px;
  border-radius: 2px;
  background: var(--accent);
}

@media (max-width: 720px) {
  .burger {
    display: flex;
  }

  .links {
    position: absolute;
    left: 0;
    right: 0;
    top: 66px;
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
    padding: 12px 20px 18px;
    background: var(--bg);
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    display: none;
  }

  .links--open {
    display: flex;
  }

  .link {
    padding: 10px 14px;
  }
}
</style>

