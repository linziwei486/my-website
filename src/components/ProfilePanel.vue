<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { content, loadContent } from '../store/content'
import { renderMarkdown } from '../utils/markdown'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

loadContent()

const site = content.site
const avatarUrl = computed(() => site.value.avatar || '/img/avatar.jpg')
const aboutHtml = computed(() => renderMarkdown(site.value.about))

const defaultIntro = [
  '我是林梓唯，计算机专业大一学生。喜欢把学到的东西做成能看见的东西，所以开始搭这个网站。',
  '这个网站从买域名、装环境、写代码到部署上线，都是自己一步步做的；后台也是自己写的，手机上输密码就能写文章。',
  '接下来想做的事：把文章写扎实一点，把作品区接上 3D 模型，再把界面收拾得更干净。',
]

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
watch(
  () => props.open,
  (v) => {
    document.body.style.overflow = v ? 'hidden' : ''
  },
)
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="overlay" @click.self="emit('close')">
      <div class="panel" role="dialog" aria-modal="true" aria-label="自我介绍">
        <button class="close" aria-label="关闭" @click="emit('close')">✕</button>

        <header class="head">
          <div class="avatar">
            <img :src="avatarUrl" alt="头像" />
          </div>
          <div class="who">
            <h2>{{ site.title }}</h2>
            <p class="role">{{ site.role || "✦ 大一计算机学生 · 前端学习中" }}</p>
          </div>
        </header>

        <section class="body">
          <div v-if="site.about" class="prose-md intro" v-html="aboutHtml"></div>
          <div v-else class="intro">
            <p v-for="(p, i) in defaultIntro" :key="i">{{ p }}</p>
          </div>

          <div class="links">
            <a :href="`mailto:${site.email}`">{{ site.email }}</a>
            <span class="dot">✦</span>
            <a :href="site.github" target="_blank" rel="noopener">GitHub</a>
          </div>
        </section>

        <footer class="foot">
          <RouterLink to="/admin" class="dev" @click="emit('close')">
            <span class="dev__icon">⌘</span>
            <span class="dev__text">
              {{ site.devTitle || '进入开发者模式' }}
              <small>{{ site.devHint || '需要密码 · 可增删文章' }}</small>
            </span>
            <span class="dev__arrow">→</span>
          </RouterLink>
        </footer>
      </div>
    </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(30, 20, 40, 0.35);
  backdrop-filter: blur(6px);
}

.panel {
  position: relative;
  width: min(520px, 100%);
  max-height: min(82svh, 720px);
  overflow-y: auto;
  padding: 28px 28px 22px;
  border-radius: 24px;
  background: #fff;
  border: 1px solid rgba(255, 92, 157, 0.22);
  box-shadow: 0 30px 80px rgba(70, 30, 90, 0.28);
}

.close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: #fff;
  color: var(--text-muted);
  font-size: 13px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.close:hover {
  color: var(--accent);
  border-color: var(--accent);
}

.head {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.avatar {
  width: 76px;
  height: 76px;
  flex: 0 0 76px;
  border-radius: 50%;
  padding: 3px;
  background: var(--grad-accent);
  box-shadow: 0 8px 22px rgba(255, 92, 157, 0.3);
}

.avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  background: #fff;
}

.who h2 {
  font-size: 24px;
  margin-bottom: 4px;
  background: var(--grad-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.role {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: var(--accent);
}

.body {
  font-size: 15px;
  line-height: 1.8;
  color: #4a4460;
}

.intro p {
  margin: 0 0 0.9em;
}

.links {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 16px;
  font-size: 14px;
}

.links a {
  color: var(--accent);
  text-decoration: none;
}

.links a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.dot {
  color: var(--border-strong);
  font-size: 10px;
}

.foot {
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px dashed var(--border-strong);
}

.dev {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: linear-gradient(120deg, #fff0f7, #f4f1ff);
  border: 1px solid rgba(255, 92, 157, 0.28);
  color: var(--text);
  text-decoration: none;
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.dev:hover {
  text-decoration: none;
  border-color: var(--accent);
  transform: translateY(-1px);
  box-shadow: 0 10px 26px rgba(255, 92, 157, 0.18);
}

.dev__icon {
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 15px;
  background: var(--grad-accent);
}

.dev__text {
  display: flex;
  flex-direction: column;
  font-size: 14.5px;
  font-weight: 600;
}

.dev__text small {
  font-weight: 400;
  font-size: 11.5px;
  color: var(--text-muted);
  margin-top: 2px;
}

.dev__arrow {
  margin-left: auto;
  color: var(--accent);
  font-size: 15px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 560px) {
  .panel {
    padding: 22px 18px 18px;
    border-radius: 20px;
  }

  .avatar {
    width: 62px;
    height: 62px;
    flex-basis: 62px;
  }

  .who h2 {
    font-size: 20px;
  }
}
</style>



