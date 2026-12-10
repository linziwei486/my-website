<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { content, applyDoc, loadContent } from '../store/content'
import { renderMarkdown } from '../utils/markdown'
import type { Project } from '../store/content'
import AvatarCropper from '../components/AvatarCropper.vue'
import { compressImage } from '../utils/image'

interface DraftChapter {
  title: string
  body: string
}

interface DraftArticle {
  slug: string
  title: string
  date: string
  tags: string
  summary: string
  body: string
  cover?: string
  chapters: DraftChapter[]
}

const authed = ref<boolean | null>(null)
const password = ref('')
const loginError = ref('')
const logging = ref(false)

const tab = ref<'articles' | 'site' | 'comments' | 'projects'>('articles')
const selected = ref<number>(-1)
const saving = ref(false)
const message = ref('')
const errorMessage = ref('')
const preview = ref(false)
const uploading = ref(false)
const cropSrc = ref('')
interface AdminComment {
  id: string
  slug: string
  nickname: string
  avatar: string
  text: string
  createdAt: string
  replyTo?: string
}
const allComments = ref<AdminComment[]>([])
const commentsLoading = ref(false)
const newPassword = ref('')
const pwMessage = ref('')

const draft = reactive<{
  site: Record<string, any>
  articles: DraftArticle[]
  projects: Project[]
}>({
  site: { title: '', tagline: '', about: '', email: '', github: '' },
  articles: [],
  projects: [],
})

const editing = computed(() => (selected.value >= 0 ? draft.articles[selected.value] : null))
const sortedIndexes = computed(() =>
  draft.articles
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.date < b.item.date ? 1 : -1)),
)

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function fillDraft(): void {
  draft.site = {
    title: content.state.site.title,
    tagline: content.state.site.tagline,
    about: content.state.site.about,
    email: content.state.site.email,
    github: content.state.site.github,
    avatar: content.state.site.avatar ?? '',
    role: content.state.site.role ?? '',
    devTitle: content.state.site.devTitle ?? '',
    devHint: content.state.site.devHint ?? '',
    aboutSubtitle: content.state.site.aboutSubtitle ?? '',
    tags: (content.state.site.tags ?? []).join(', '),
    factsText: (content.state.site.facts ?? []).map((f) => f.label + ' | ' + f.value).join('\n'),
    aboutTitle: content.state.site.aboutTitle ?? '',
    articlesTitle: content.state.site.articlesTitle ?? '',
    projectsTitle: content.state.site.projectsTitle ?? '',
  }
  draft.projects = (content.state.projects ?? []).map((item) => ({ ...item }))
  draft.articles = content.state.articles.map((item) => ({
    slug: item.slug,
    title: item.title,
    date: item.date,
    tags: item.tags.join(', '),
    summary: item.summary,
    body: item.body,
    cover: item.cover,
    chapters: (item.chapters ?? []).map((ch) => ({ title: ch.title, body: ch.body })),
  }))
  selected.value = draft.articles.length ? 0 : -1
}

async function checkSession(): Promise<void> {
  try {
    const res = await fetch('/api/session')
    const json = (await res.json()) as { authed: boolean }
    authed.value = Boolean(json.authed)
    if (authed.value) {
      // 先把线上内容拉下来，再填充编辑器，否则列表永远是空的
      await loadContent(true)
      fillDraft()
    }
  } catch {
    authed.value = false
    errorMessage.value = '连不上后端（本地开发请确认 npm run dev 正在运行）'
  }
}

async function login(): Promise<void> {
  loginError.value = ''
  logging.value = true
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value }),
    })
    if (!res.ok) {
      loginError.value = '密码不对'
      return
    }
    authed.value = true
    password.value = ''
    await checkSession()
  } catch {
    loginError.value = '网络错误，稍后再试'
  } finally {
    logging.value = false
  }
}

async function logout(): Promise<void> {
  await fetch('/api/logout', { method: 'POST' })
  authed.value = false
  draft.articles = []
}

function newArticle(): void {
  const index = draft.articles.length
  draft.articles.push({
    slug: `post-${today().replaceAll('-', '')}-${index + 1}`,
    title: '',
    date: today(),
    tags: '',
    summary: '',
    body: '',
    chapters: [],
  })
  selected.value = index
  preview.value = false
}

function removeArticle(index: number): void {
  if (!confirm(`删除《${draft.articles[index].title || '未命名'}》？`)) return
  draft.articles.splice(index, 1)
  if (selected.value >= draft.articles.length) selected.value = draft.articles.length - 1
}

function addChapter(): void {
  if (!editing.value) return
  editing.value.chapters.push({
    title: `第 ${editing.value.chapters.length + 1} 章`,
    body: '',
  })
}

function removeChapter(index: number): void {
  if (!editing.value) return
  if (!confirm(`删除「${editing.value.chapters[index].title || '第 ' + (index + 1) + ' 章'}」？`)) return
  editing.value.chapters.splice(index, 1)
}

function validate(): string | null {
  const slugs = new Set<string>()
  for (const item of draft.articles) {
    if (!item.title.trim()) return '有文章没填标题'
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.slug)) {
      return `网址片段「${item.slug}」不合法：只能小写字母、数字和连字符`
    }
    if (slugs.has(item.slug)) return `网址片段「${item.slug}」重复了`
    slugs.add(item.slug)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return '日期格式要是 YYYY-MM-DD'
  }
  return null
}

async function save(): Promise<void> {
  errorMessage.value = ''
  message.value = ''
  const invalid = validate()
  if (invalid) {
    errorMessage.value = invalid
    return
  }
  saving.value = true
  try {
    const sitePayload = {
      ...draft.site,
      tags: String(draft.site.tags ?? '')
        .split(',')
        .map((t: string) => t.trim())
        .filter(Boolean),
      facts: String((draft.site as { factsText?: string }).factsText ?? '')
        .split('\n')
        .map((line: string) => line.split('|'))
        .filter((parts: string[]) => parts.length >= 2 && parts[0].trim())
        .map((parts: string[]) => ({
          label: parts[0].trim(),
          value: parts.slice(1).join('|').trim(),
        })),
    }
    delete (sitePayload as { factsText?: string }).factsText
    const payload = {
      site: sitePayload,
      projects: draft.projects,
      articles: draft.articles.map((item) => ({
        slug: item.slug.trim(),
        title: item.title.trim(),
        date: item.date,
        tags: item.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        summary: item.summary.trim(),
        body: item.body,
        cover: item.cover,
        chapters: item.chapters
          .map((ch) => ({ title: ch.title.trim(), body: ch.body }))
          .filter((ch) => ch.title || ch.body.trim()),
      })),
    }
    const res = await fetch('/api/admin/doc', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(json.error ?? `保存失败（${res.status}）`)
    }
    const doc = await res.json()
    applyDoc(doc)
    message.value = '已保存，刷新页面即可看到最新内容'
  } catch (e) {
    errorMessage.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

async function uploadFile(file: File, target: 'cover' | 'body' | 'avatar'): Promise<void> {
  errorMessage.value = ''
  uploading.value = true
  try {
    const { dataUrl, name } = await compressImage(file)
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, name }),
    })
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(json.error ?? '上传失败')
    }
    const { url } = (await res.json()) as { url: string }
    if (target === 'avatar') {
      draft.site.avatar = url
      message.value = '头像已上传，记得点「保存全部」'
    } else if (target === 'cover' && editing.value) {
      editing.value.cover = url
    } else if (editing.value) {
      editing.value.body += `\n\n![图片](${url})\n`
      message.value = '图片已插入到正文末尾'
    }
  } catch (e) {
    errorMessage.value = (e as Error).message
  } finally {
    uploading.value = false
  }
}

function onPickCover(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void uploadFile(file, 'cover')
  input.value = ''
}

function onPickAvatar(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    cropSrc.value = String(reader.result ?? '')
  }
  reader.readAsDataURL(file)
}

/** 裁剪确认后：裁好的图直接上传 */
async function onCropConfirm(dataUrl: string): Promise<void> {
  cropSrc.value = ''
  errorMessage.value = ''
  uploading.value = true
  try {
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, name: 'avatar.png' }),
    })
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(json.error ?? '上传失败')
    }
    const { url } = (await res.json()) as { url: string }
    draft.site.avatar = url
    message.value = '头像已更新，记得点「保存全部」'
  } catch (e) {
    errorMessage.value = (e as Error).message
  } finally {
    uploading.value = false
  }
}

function onPickBody(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void uploadFile(file, 'body')
  input.value = ''
}

function addProject(): void {
  draft.projects.push({
    id: 'p' + Date.now().toString(36),
    icon: '✦',
    title: '新作品',
    status: '整理中',
    desc: '',
    link: '',
  })
}

function removeProject(index: number): void {
  if (!window.confirm('删除这个作品？')) return
  draft.projects.splice(index, 1)
}

async function openComments(): Promise<void> {
  tab.value = 'comments'
  commentsLoading.value = true
  try {
    const res = await fetch('/api/admin/comments', { cache: 'no-store' })
    if (!res.ok) throw new Error('加载失败')
    const data = (await res.json()) as { comments: AdminComment[] }
    allComments.value = data.comments ?? []
  } catch (e) {
    errorMessage.value = (e as Error).message
  } finally {
    commentsLoading.value = false
  }
}

async function removeComment(item: AdminComment): Promise<void> {
  if (!window.confirm(`删除 ${item.nickname} 的这条留言？`)) return
  try {
    const res = await fetch('/api/admin/comments', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: item.slug, id: item.id }),
    })
    if (!res.ok) throw new Error('删除失败')
    allComments.value = allComments.value.filter((c) => c.id !== item.id)
  } catch (e) {
    errorMessage.value = (e as Error).message
  }
}

function shortTime(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

async function changePassword(): Promise<void> {
  pwMessage.value = ''
  if (newPassword.value.length < 6) {
    pwMessage.value = '新密码至少 6 位'
    return
  }
  try {
    const res = await fetch('/api/admin/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword: newPassword.value }),
    })
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      throw new Error(json.error ?? '修改失败')
    }
    pwMessage.value = '密码已修改，下次用新密码登录'
    newPassword.value = ''
  } catch (e) {
    pwMessage.value = (e as Error).message
  }
}

onMounted(checkSession)
</script>

<template>
  <div class="container admin">
    <!-- 未登录 -->
    <section v-if="authed === false" class="login">
      <div class="login__card card">
        <p class="login__mark">✦</p>
        <h1>内容后台</h1>
        <p class="login__hint">输入密码后可以写文章、传图片、改简介。</p>
        <input
          v-model="password"
          class="input"
          type="password"
          placeholder="管理密码"
          autocomplete="current-password"
          @keyup.enter="login"
        />
        <p v-if="loginError" class="msg msg--error">{{ loginError }}</p>
        <button class="btn btn--primary login__btn" :disabled="logging || !password" @click="login">
          {{ logging ? '登录中…' : '进入后台' }}
        </button>
        <p v-if="errorMessage" class="msg msg--error">{{ errorMessage }}</p>
      </div>
    </section>

    <!-- 已登录 -->
    <section v-else-if="authed" class="panel">
      <header class="panel__head">
        <div>
          <h1>内容后台</h1>
          <p class="panel__sub">内容存在服务端，保存后所有设备立即可见 · 本机 2 小时内免密</p>
        </div>
        <div class="panel__actions">
          <RouterLink to="/" class="btn">看网站</RouterLink>
          <button class="btn" @click="logout">退出</button>
        </div>
      </header>

      <section class="avatar-card">
        <div class="avatar-card__label">头像</div>
        <div class="avatar-edit">
          <img class="avatar-edit__img" :src="draft.site.avatar || '/img/avatar.jpg'" alt="头像预览" />
          <div class="avatar-edit__side">
            <label class="btn btn--sm">
              选择图片
              <input type="file" accept="image/*" hidden @change="onPickAvatar" />
            </label>
            <button
              v-if="draft.site.avatar"
              class="btn btn--sm btn--ghost"
              type="button"
              @click="draft.site.avatar = ''"
            >
              恢复默认
            </button>
            <span v-if="uploading" class="avatar-edit__hint">上传中…</span>
            <span v-else class="avatar-edit__hint">选图后可拖动裁剪</span>
          </div>
        </div>
      </section>

      <div class="tabs">
        <button class="tab" :class="{ 'is-active': tab === 'articles' }" @click="tab = 'articles'">
          文章 <span class="tab__count">{{ draft.articles.length }}</span>
        </button>
        <button class="tab" :class="{ 'is-active': tab === 'site' }" @click="tab = 'site'">
          站点文案
        </button>
        <button class="tab" :class="{ 'is-active': tab === 'projects' }" @click="tab = 'projects'">
          作品 <span class="tab__count">{{ draft.projects.length }}</span>
        </button>
        <button class="tab" :class="{ 'is-active': tab === 'comments' }" @click="openComments">
          留言 <span class="tab__count">{{ allComments.length }}</span>
        </button>
      </div>

      <!-- 文章 -->
      <div v-if="tab === 'articles'" class="articles">
        <aside class="list">
          <button class="btn btn--primary new" @click="newArticle">＋ 新建文章</button>
          <button
            v-for="entry in sortedIndexes"
            :key="entry.index"
            class="list__item"
            :class="{ 'is-active': selected === entry.index }"
            @click="selected = entry.index"
          >
            <span class="list__title">{{ entry.item.title || '未命名' }}</span>
            <span class="list__date">{{ entry.item.date }}</span>
          </button>
          <p v-if="!draft.articles.length" class="list__empty">还没有文章，点上面新建</p>
        </aside>

        <div v-if="editing" class="editor">
          <div class="grid">
            <label class="field">
              <span>标题</span>
              <input v-model="editing.title" class="input" placeholder="我的第一篇文章" />
            </label>
            <label class="field">
              <span>日期</span>
              <input v-model="editing.date" class="input" type="date" />
            </label>
            <label class="field">
              <span>网址片段（英文）</span>
              <input v-model="editing.slug" class="input" placeholder="my-first-post" />
            </label>
            <label class="field">
              <span>标签（逗号分隔）</span>
              <input v-model="editing.tags" class="input" placeholder="随笔, 建站" />
            </label>
          </div>

          <label class="field">
            <span>摘要（列表页显示）</span>
            <input v-model="editing.summary" class="input" placeholder="一句话介绍这篇文章" />
          </label>

          <div class="field">
            <span>封面图</span>
            <div class="cover">
              <img v-if="editing.cover" :src="editing.cover" alt="封面" />
              <div class="cover__actions">
                <label class="btn">
                  选择图片
                  <input type="file" accept="image/*" hidden @change="onPickCover" />
                </label>
                <button v-if="editing.cover" class="btn" @click="editing.cover = ''">移除</button>
              </div>
            </div>
          </div>

          <div class="field">
            <div class="field__row">
              <span>正文（Markdown）</span>
              <span class="field__tools">
                <button class="mini" :class="{ 'is-active': !preview }" @click="preview = false">编辑</button>
                <button class="mini" :class="{ 'is-active': preview }" @click="preview = true">预览</button>
                <label class="mini mini--file">
                  插入图片
                  <input type="file" accept="image/*" hidden @change="onPickBody" />
                </label>
              </span>
            </div>
            <textarea
              v-if="!preview"
              v-model="editing.body"
              class="input textarea"
              rows="16"
              placeholder="支持 Markdown：# 标题、**加粗**、- 列表、```代码```"
            ></textarea>
            <div v-else class="preview prose-md" v-html="renderMarkdown(editing.body)"></div>
          </div>

          <!-- 章节 -->
          <div class="field">
            <div class="field__row">
              <span>章节（可选 · 读者可在文章里切换）</span>
              <span class="field__tools">
                <button class="mini" type="button" @click="addChapter">＋ 新增章节</button>
              </span>
            </div>
            <p v-if="!editing.chapters.length" class="field__hint">
              还没有章节。加上章节后，文章页会出现目录，读者可以一章一章地看。
            </p>
            <div v-for="(ch, i) in editing.chapters" :key="i" class="chapter">
              <div class="chapter__head">
                <span class="chapter__no">{{ i + 1 }}</span>
                <input v-model="ch.title" class="input" placeholder="章节标题" />
                <button class="mini mini--danger" type="button" @click="removeChapter(i)">删除</button>
              </div>
              <textarea
                v-model="ch.body"
                class="input textarea"
                rows="6"
                placeholder="本章内容（Markdown）"
              ></textarea>
            </div>
          </div>

          <div class="editor__foot">
            <button class="btn btn--danger" @click="removeArticle(selected)">删除这篇</button>
            <span v-if="uploading" class="msg">图片上传中…</span>
          </div>
        </div>
        <div v-else class="editor editor--empty">
          <p>左边新建一篇，或者选一篇来改。</p>
        </div>
      </div>

      <!-- 作品管理 -->
      <div v-else-if="tab === 'projects'" class="projects-admin">
        <button class="btn btn--primary new" type="button" @click="addProject">＋ 新增作品</button>
        <p v-if="!draft.projects.length" class="hint">还没有作品，点上面新增</p>
        <div v-for="(item, i) in draft.projects" :key="item.id" class="proj">
          <div class="proj__row">
            <label class="field field--tiny">
              <span>图标</span>
              <input v-model="item.icon" class="input" maxlength="4" />
            </label>
            <label class="field">
              <span>标题</span>
              <input v-model="item.title" class="input" />
            </label>
            <label class="field field--tiny">
              <span>状态</span>
              <input v-model="item.status" class="input" placeholder="整理中" />
            </label>
            <button class="btn btn--sm btn--ghost" type="button" @click="removeProject(i)">删除</button>
          </div>
          <label class="field">
            <span>简介</span>
            <textarea v-model="item.desc" class="input textarea" rows="2"></textarea>
          </label>
          <label class="field">
            <span>链接（可选）</span>
            <input v-model="item.link" class="input" placeholder="https://…" />
          </label>
        </div>
      </div>

      <!-- 留言管理 -->
      <div v-else-if="tab === 'comments'" class="comments-admin">
        <p v-if="commentsLoading" class="hint">加载中…</p>
        <p v-else-if="!allComments.length" class="hint">还没有留言</p>
        <template v-else>
          <div v-for="item in allComments" :key="item.id" class="cmt">
            <div class="cmt__body">
              <div class="cmt__top">
                <span class="cmt__nick">{{ item.nickname }}</span>
                <span class="cmt__slug">/{{ item.slug }}</span>
                <time class="cmt__time">{{ shortTime(item.createdAt) }}</time>
              </div>
              <p class="cmt__text">{{ item.text }}</p>
            </div>
            <button class="btn btn--sm btn--ghost" type="button" @click="removeComment(item)">删除</button>
          </div>
        </template>
      </div>

      <!-- 站点文案 -->
      <div v-else-if="tab === 'site'" class="site">
        <label class="field">
          <span>站点标题（首页大字）</span>
          <input v-model="draft.site.title" class="input" />
        </label>
        <label class="field">
          <span>一句话简介（首页标题下面）</span>
          <input v-model="draft.site.tagline" class="input" />
        </label>
        <label class="field">
          <span>身份行（自我介绍面板、头像下面那行）</span>
          <input v-model="draft.site.role" class="input" placeholder="大一计算机学生 · 前端学习中" />
        </label>
        <div class="grid">
          <label class="field">
            <span>开发者入口标题</span>
            <input v-model="draft.site.devTitle" class="input" placeholder="进入开发者模式" />
          </label>
          <label class="field">
            <span>开发者入口说明（小字）</span>
            <input v-model="draft.site.devHint" class="input" placeholder="需要密码 · 可增删文章" />
          </label>
        </div>
        <div class="grid">
          <label class="field">
            <span>关于页大标题</span>
            <input v-model="draft.site.aboutTitle" class="input" placeholder="关于我" />
          </label>
          <label class="field">
            <span>文章页大标题</span>
            <input v-model="draft.site.articlesTitle" class="input" placeholder="文章" />
          </label>
        </div>
        <label class="field">
          <span>作品页大标题</span>
          <input v-model="draft.site.projectsTitle" class="input" placeholder="作品" />
        </label>
        <label class="field">
          <span>关于页副标题</span>
          <input v-model="draft.site.aboutSubtitle" class="input" placeholder="✦ 一个还在长大的前端新人" />
        </label>
        <label class="field">
          <span>自我介绍 / 关于页正文（Markdown，留空则用默认三段）</span>
          <textarea v-model="draft.site.about" class="input textarea" rows="10"></textarea>
        </label>
        <label class="field">
          <span>技术标签（逗号分隔，显示在「在用的技术」）</span>
          <input v-model="draft.site.tags" class="input" placeholder="HTML / CSS, Vue 3 + Vite, TypeScript" />
        </label>
        <label class="field">
          <span>简单情况（每行一条，格式：标签 | 内容）</span>
          <textarea
            v-model="draft.site.factsText"
            class="input textarea"
            rows="4"
            placeholder="学校 | 大一在读，计算机专业"
          ></textarea>
        </label>
        <div class="grid">
          <label class="field">
            <span>邮箱</span>
            <input v-model="draft.site.email" class="input" />
          </label>
          <label class="field">
            <span>GitHub 地址</span>
            <input v-model="draft.site.github" class="input" />
          </label>
        </div>
      </div>

      <section class="pw">
        <h3>修改后台密码</h3>
        <div class="pw__row">
          <input
            v-model="newPassword"
            class="input"
            type="password"
            placeholder="新密码（至少 6 位）"
            autocomplete="new-password"
          />
          <button class="btn" type="button" @click="changePassword">修改密码</button>
        </div>
        <p v-if="pwMessage" class="pw__msg">{{ pwMessage }}</p>
      </section>

      <footer class="bar">
        <span v-if="message" class="msg msg--ok">{{ message }}</span>
        <span v-if="errorMessage" class="msg msg--error">{{ errorMessage }}</span>
        <button class="btn btn--primary" :disabled="saving" @click="save">
          {{ saving ? '保存中…' : '保存全部' }}
        </button>
      </footer>
    </section>

    <p v-else class="checking">正在检查登录状态…</p>
  </div>
  <AvatarCropper
    v-if="cropSrc"
    :src="cropSrc"
    @confirm="onCropConfirm"
    @cancel="cropSrc = ''"
  />
</template>

<style scoped>
.chapter {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.chapter__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.chapter__no {
  width: 24px;
  height: 24px;
  flex: 0 0 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: var(--grad-accent);
}

.chapter__head .input {
  flex: 1;
}

.mini--danger {
  color: #d93a46;
  border-color: rgba(217, 58, 70, 0.35);
}

.field__hint {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-muted);
}
.projects-admin {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.proj {
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.proj__row {
  display: flex;
  gap: 10px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.proj__row .field {
  flex: 1 1 160px;
}

.proj__row .field--tiny {
  flex: 0 0 86px;
}

.comments-admin {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cmt {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
}

.cmt__body {
  flex: 1;
  min-width: 0;
}

.cmt__top {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.cmt__nick {
  font-weight: 700;
  font-size: 14px;
}

.cmt__slug {
  font-size: 12px;
  color: var(--accent-2);
}

.cmt__time {
  font-size: 12px;
  color: var(--text-muted);
  margin-left: auto;
}

.cmt__text {
  margin: 6px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: #4a4460;
  word-break: break-word;
}
.avatar-card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 16px 20px;
  margin-bottom: 18px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
}

.avatar-card__label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
  flex: 0 0 auto;
}

.avatar-edit {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar-edit__img {
  width: 86px;
  height: 86px;
  flex: 0 0 86px;
  border-radius: 50%;
  object-fit: cover;
  background: #fff;
  padding: 3px;
  box-shadow: 0 0 0 2px rgba(255, 92, 157, 0.35);
}

.avatar-edit__side {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.avatar-edit__hint {
  font-size: 12px;
  color: var(--text-muted);
}
.pw {
  margin-top: 18px;
  padding: 18px 20px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
}

.pw h3 {
  font-size: 15px;
  margin-bottom: 12px;
}

.pw__row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.pw__row .input {
  flex: 1 1 220px;
}

.pw__msg {
  margin: 10px 0 0;
  font-size: 13px;
  color: var(--accent);
}
.admin {
  padding: 48px 0 120px;
  max-width: 1040px;
}

/* 登录 */
.login {
  display: flex;
  justify-content: center;
  padding: 40px 0;
}

.login__card {
  width: 100%;
  max-width: 380px;
  padding: 32px 28px;
  text-align: center;
}

.login__mark {
  margin: 0 0 6px;
  font-size: 26px;
  color: var(--accent);
}

.login__card h1 {
  font-size: 22px;
  margin-bottom: 8px;
}

.login__hint {
  color: var(--text-muted);
  font-size: 14px;
  margin-bottom: 20px;
}

.login__btn {
  width: 100%;
  margin-top: 12px;
}

/* 面板 */
.panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.panel__head h1 {
  font-size: 26px;
}

.panel__sub {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}

.panel__actions {
  display: flex;
  gap: 8px;
}

.tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 18px;
}

.tab {
  padding: 8px 16px;
  border-radius: var(--radius-btn);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.tab.is-active {
  color: #fff;
  background: var(--grad-accent);
  border-color: transparent;
}

.tab__count {
  opacity: 0.75;
  font-size: 12px;
}

/* 文章编辑 */
.articles {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 18px;
  align-items: start;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  position: sticky;
  top: 84px;
}

.new {
  width: 100%;
  margin-bottom: 6px;
}

.list__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  text-align: left;
  cursor: pointer;
  font-size: 14px;
  color: var(--text);
}

.list__item.is-active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.list__title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list__date {
  font-size: 12px;
  color: var(--text-muted);
  font-family: var(--font-mono);
}

.list__empty {
  font-size: 13px;
  color: var(--text-muted);
  padding: 8px 4px;
}

.editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.editor--empty {
  min-height: 200px;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 14px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 600;
}

.field__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.field__tools {
  display: flex;
  gap: 6px;
}

.input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font-size: 15px;
  font-family: inherit;
  font-weight: 400;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-weak);
}

.textarea {
  resize: vertical;
  line-height: 1.7;
  font-family: var(--font-mono);
  font-size: 14px;
}

.preview {
  padding: 16px;
  border-radius: 12px;
  border: 1px dashed var(--border-strong);
  background: var(--bg);
  min-height: 200px;
}

.cover img {
  width: 100%;
  max-height: 220px;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid var(--border);
  margin-bottom: 8px;
}

.cover__actions {
  display: flex;
  gap: 8px;
}

.mini {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.mini.is-active {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--accent-soft);
}

.mini--file {
  cursor: pointer;
}

.editor__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

/* 站点文案 */
.site {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

/* 底部保存条 */
.bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 18px;
  padding: 14px 18px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  position: sticky;
  bottom: 16px;
}

.msg {
  font-size: 13px;
}

.msg--ok {
  color: #16a34a;
}

.msg--error {
  color: #e11d48;
  margin: 8px 0 0;
  font-size: 13px;
}

.btn--danger {
  color: #e11d48;
  border-color: #fecdd3;
}

.checking {
  padding: 60px 0;
  text-align: center;
  color: var(--text-muted);
}

@media (max-width: 820px) {
  .articles {
    grid-template-columns: 1fr;
  }
  .list {
    position: static;
  }
  .grid {
    grid-template-columns: 1fr;
  }
  .panel__head h1 {
    font-size: 22px;
  }
}
</style>















