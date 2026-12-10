import { computed, reactive, ref } from 'vue'

export interface Site {
  title: string
  tagline: string
  about: string
  email: string
  github: string
  /** 头像地址，留空则用站点默认图 */
  avatar?: string
  /** 自我介绍面板里的身份行 */
  role?: string
  /** 开发者入口标题 */
  devTitle?: string
  /** 开发者入口的说明小字 */
  devHint?: string
  /** 关于页副标题 */
  aboutSubtitle?: string
  /** 关于页「在用的技术」标签 */
  tags?: string[]
  /** 关于页「简单情况」条目 */
  facts?: { label: string; value: string }[]
  /** 各页面大标题 */
  aboutTitle?: string
  articlesTitle?: string
  projectsTitle?: string
}

export interface Project {
  id: string
  icon: string
  title: string
  status: string
  desc: string
  link?: string
}

export interface Chapter {
  /** 章节标题 */
  title: string
  /** 章节正文（Markdown） */
  body: string
}

export interface Article {
  slug: string
  title: string
  date: string
  tags: string[]
  summary: string
  body: string
  cover?: string
  /** 分章节内容；有内容时正文区按章节切换 */
  chapters?: Chapter[]
}

export interface Doc {
  site: Site
  articles: Article[]
  projects?: Project[]
  updatedAt: string
}

const fallback: Doc = {
  site: {
    title: '林梓唯',
    tagline: '在搭自己的网站。这里记录我的学习、项目，和一些还没想明白的好奇心。',
    about: '',
    email: '914338695@qq.com',
    github: 'https://github.com/linziwei486',
  },
  articles: [],
  updatedAt: new Date().toISOString(),
}

const state = reactive<Doc>(structuredClone(fallback))
const loading = ref(true)
const error = ref<string | null>(null)
let loaded = false

export const content = {
  state,
  loading,
  error,
  site: computed(() => state.site),
  projects: computed(() => state.projects ?? []),
  articles: computed(() =>
    [...state.articles].sort((a, b) => (a.date < b.date ? 1 : -1)),
  ),
  latest: (count = 3) => content.articles.value.slice(0, count),
  find: (slug: string) => state.articles.find((item) => item.slug === slug),
}

export async function loadContent(force = false): Promise<void> {
  if (loaded && !force) return
  loading.value = true
  error.value = null
  try {
    const res = await fetch('/api/content', { headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const doc = (await res.json()) as Doc
    state.site = { ...fallback.site, ...doc.site }
    state.articles = Array.isArray(doc.articles) ? doc.articles : []
    state.projects = Array.isArray(doc.projects) ? doc.projects : []
    state.updatedAt = doc.updatedAt ?? new Date().toISOString()
    loaded = true
  } catch (e) {
    // 没有后端（比如纯静态部署）时退回内置默认内容，页面不至于空白
    error.value = (e as Error).message
    state.site = structuredClone(fallback.site)
    state.articles = []
  } finally {
    loading.value = false
  }
}

export function applyDoc(doc: Doc): void {
  state.site = { ...fallback.site, ...doc.site }
  state.articles = doc.articles ?? []
  state.updatedAt = doc.updatedAt ?? new Date().toISOString()
  loaded = true
}





