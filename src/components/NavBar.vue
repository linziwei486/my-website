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
      <RouterLink to="/" class="brand">林梓唯</RouterLink>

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
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.nav__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
}

.brand {
  font-weight: 600;
  font-size: 17px;
  color: var(--text);
  letter-spacing: 0.5px;
}

.brand:hover {
  text-decoration: none;
  color: var(--accent);
}

.links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.link {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 15px;
  color: var(--text-muted);
  transition: color 0.15s ease, background 0.15s ease;
}

.link:hover {
  color: var(--text);
  text-decoration: none;
  background: var(--bg-subtle);
}

.link.is-active {
  color: var(--accent);
  font-weight: 500;
}

.link--ext::after {
  content: ' ↗';
  font-size: 12px;
}

.burger {
  display: none;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-btn);
  background: var(--bg);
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
  background: var(--text);
}

@media (max-width: 720px) {
  .burger {
    display: flex;
  }

  .links {
    position: absolute;
    left: 0;
    right: 0;
    top: 64px;
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
    padding: 8px 20px 16px;
    background: var(--bg);
    border-bottom: 1px solid var(--border);
    display: none;
  }

  .links--open {
    display: flex;
  }

  .link {
    padding: 8px 12px;
    border-bottom: 1px solid var(--border);
  }

  .links--open .link:last-child {
    border-bottom: none;
  }
}
</style>
