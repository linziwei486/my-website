/**
 * 内容后台核心逻辑（与框架无关）
 * - 内容：Vercel Blob（每次写入新文件名，读取取最新一份，绕开 CDN 缓存）
 * - 图片：Vercel Blob；本地无环境变量时写入 public/uploads
 * - 鉴权：ADMIN_PASSWORD + HMAC 签名 HttpOnly Cookie
 *
 * api/*.ts 与本地 Vite 中间件都调用这里的 handle()。
 */
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'

export interface Site {
  title: string
  tagline: string
  about: string
  email: string
  github: string
}

export interface Article {
  slug: string
  title: string
  date: string
  tags: string[]
  summary: string
  body: string
  cover?: string
}

export interface Project {
  id: string
  icon: string
  title: string
  status: string
  desc: string
  link?: string
}

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'p1',
    icon: '◈',
    title: '3D 建模作品',
    status: '整理中',
    desc: '用 Blender 做的模型，之后会转成 glTF 放到网页里，可以直接拖动旋转查看。',
  },
  {
    id: 'p2',
    icon: '▷',
    title: '视频作品',
    status: '整理中',
    desc: '剪辑过的短片与练习，采用外链嵌入的方式，不占用网站流量。',
  },
  {
    id: 'p3',
    icon: '✦',
    title: '这个网站本身',
    status: '进行中',
    desc: 'Vue 3 + Vite + TypeScript 从零搭建，代码放在 GitHub 上，可以当作一个开源项目看。',
  },
]

export interface Doc {
  site: Site
  articles: Article[]
  projects?: Project[]
  updatedAt: string
}

export interface Result {
  status: number
  body: unknown
  cookies?: string[]
}

const DOC_KEY = 'lzw:doc'
const AUTH_PREFIX = 'auth/pw-'
const DOC_PREFIX = 'content/doc-'
const COOKIE = 'lzw_session'
const SESSION_HOURS = 2
const KEEP_VERSIONS = 5

const defaultDoc = (): Doc => ({
  site: {
    title: '林梓唯',
    tagline: '在搭自己的网站。这里记录我的学习、项目，和一些还没想明白的好奇心。',
    about: '',
    email: '914338695@qq.com',
    github: 'https://github.com/linziwei486',
  },
  articles: [],
  updatedAt: new Date().toISOString(),
})

/* ------------------------------------------------------------------ KV（可选） */

function kvBase(): string | undefined {
  return process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
}

function kvToken(): string | undefined {
  return process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
}

async function redis(command: unknown[]): Promise<unknown> {
  const res = await fetch(kvBase()!, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${kvToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  })
  if (!res.ok) throw new Error(`KV ${res.status}`)
  const json = (await res.json()) as { result?: unknown }
  return json.result
}

/* ------------------------------------------------------------------ 存储 */

function blobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN
}

function localDocPath(): string {
  return path.join(process.cwd(), '.data', 'db.json')
}

async function readDocFromBlob(token: string): Promise<Doc | null> {
  const { list } = await import('@vercel/blob')
  const found = await list({ prefix: DOC_PREFIX, token, limit: 100 })
  if (!found.blobs.length) return null
  const newest = [...found.blobs].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1))[0]
  const res = await fetch(newest.url, { cache: 'no-store' })
  if (!res.ok) return null
  return (await res.json()) as Doc
}

async function writeDocToBlob(doc: Doc, token: string): Promise<void> {
  const { put, list, del } = await import('@vercel/blob')
  await put(`${DOC_PREFIX}${Date.now()}.json`, JSON.stringify(doc), {
    access: 'public',
    token,
    contentType: 'application/json',
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  })
  try {
    const found = await list({ prefix: DOC_PREFIX, token, limit: 100 })
    const sorted = [...found.blobs].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1))
    const stale = sorted.slice(KEEP_VERSIONS).map((b) => b.url)
    if (stale.length) await del(stale, { token })
  } catch {
    /* 清理失败不影响保存 */
  }
}

export async function readDoc(): Promise<Doc> {
  try {
    const bt = blobToken()
    if (bt) return (await readDocFromBlob(bt)) ?? defaultDoc()
    if (kvBase() && kvToken()) {
      const raw = (await redis(['GET', DOC_KEY])) as string | null
      return raw ? (JSON.parse(raw) as Doc) : defaultDoc()
    }
    const raw = await fs.readFile(localDocPath(), 'utf8')
    return JSON.parse(raw) as Doc
  } catch {
    return defaultDoc()
  }
}

export async function writeDoc(doc: Doc): Promise<Doc> {
  const next: Doc = { ...doc, updatedAt: new Date().toISOString() }
  const bt = blobToken()
  if (bt) {
    await writeDocToBlob(next, bt)
    return next
  }
  if (kvBase() && kvToken()) {
    await redis(['SET', DOC_KEY, JSON.stringify(next)])
    return next
  }
  if (process.env.VERCEL) {
    throw new Error('还没连接存储：请在 Vercel 创建 Blob 并连接本项目')
  }
  const file = localDocPath()
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, JSON.stringify(next, null, 2), 'utf8')
  return next
}

/* ------------------------------------------------------------------ 图片 */

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function saveImage(
  dataUrl: string,
  baseName: string,
): Promise<{ url: string; local: boolean }> {
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(dataUrl)
  if (!match) throw new Error('图片格式不对')
  const mime = match[1].toLowerCase()
  if (!ALLOWED.includes(mime)) throw new Error('只支持 jpg / png / webp / gif')
  const buffer = Buffer.from(match[2], 'base64')
  if (buffer.byteLength > 4 * 1024 * 1024) throw new Error('图片超过 4MB')

  const ext = mime.split('/')[1].replace('jpeg', 'jpg')
  const safe = baseName.replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'image'
  const filename = `${Date.now()}-${safe}-${randomUUID().slice(0, 6)}.${ext}`

  const token = blobToken()
  if (token) {
    const { put } = await import('@vercel/blob')
    const { url } = await put(`uploads/${filename}`, buffer, {
      access: 'public',
      token,
      contentType: mime,
      addRandomSuffix: false,
    })
    return { url, local: false }
  }

  if (process.env.VERCEL) {
    throw new Error('还没连接 Blob 存储')
  }

  const dir = path.join(process.cwd(), 'public', 'uploads')
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, filename), buffer)
  return { url: `/uploads/${filename}`, local: true }
}

/* ------------------------------------------------------------------ 鉴权 */

function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'dev-password'
}

/* ---------------- 密码（可在线修改，存私有随机路径） ---------------- */

interface AuthConfig {
  salt: string
  hash: string
  updatedAt: string
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex')
}

async function readAuthConfig(): Promise<AuthConfig | null> {
  try {
    const bt = blobToken()
    if (bt) {
      const { list } = await import('@vercel/blob')
      const found = await list({ prefix: AUTH_PREFIX, token: bt, limit: 100 })
      if (!found.blobs.length) return null
      const newest = [...found.blobs].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1))[0]
      const res = await fetch(newest.url, { cache: 'no-store' })
      if (!res.ok) return null
      return (await res.json()) as AuthConfig
    }
    const raw = await fs.readFile(path.join(process.cwd(), '.data', 'auth.json'), 'utf8')
    return JSON.parse(raw) as AuthConfig
  } catch {
    return null
  }
}

async function writeAuthConfig(password: string): Promise<void> {
  const salt = randomBytes(16).toString('hex')
  const cfg: AuthConfig = {
    salt,
    hash: hashPassword(password, salt),
    updatedAt: new Date().toISOString(),
  }
  const bt = blobToken()
  if (bt) {
    const { put, list, del } = await import('@vercel/blob')
    await put(`${AUTH_PREFIX}${Date.now()}.json`, JSON.stringify(cfg), {
      access: 'public',
      token: bt,
      contentType: 'application/json',
      addRandomSuffix: true,
    })
    try {
      const found = await list({ prefix: AUTH_PREFIX, token: bt, limit: 100 })
      const sorted = [...found.blobs].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1))
      const stale = sorted.slice(3).map((b) => b.url)
      if (stale.length) await del(stale, { token: bt })
    } catch {
      /* 清理失败不影响 */
    }
    return
  }
  const dir = path.join(process.cwd(), '.data')
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, 'auth.json'), JSON.stringify(cfg), 'utf8')
}

export async function verifyPassword(input: string): Promise<boolean> {
  const cfg = await readAuthConfig()
  if (cfg) {
    const got = Buffer.from(hashPassword(input, cfg.salt), 'hex')
    const want = Buffer.from(cfg.hash, 'hex')
    return got.length === want.length && timingSafeEqual(got, want)
  }
  const expected = adminPassword()
  return input.length === expected.length && timingSafeEqual(Buffer.from(input), Buffer.from(expected))
}

function secret(): string {
  return process.env.SESSION_SECRET || `lzw-secret-${adminPassword()}`
}

function sign(value: string): string {
  return createHmac('sha256', secret()).update(value).digest('hex')
}

function makeCookie(): string {
  const exp = Date.now() + SESSION_HOURS * 60 * 60 * 1000
  const value = `${exp}.${sign(String(exp))}`
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_HOURS * 3600}${secure}`
}

const clearCookie = (): string => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`

function readCookie(header: string | undefined): string | undefined {
  if (!header) return undefined
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === COOKIE) return rest.join('=')
  }
  return undefined
}

export function isAuthed(cookieHeader: string | undefined): boolean {
  const raw = readCookie(cookieHeader)
  if (!raw) return false
  const [exp, sig] = raw.split('.')
  if (!exp || !sig) return false
  if (Number(exp) < Date.now()) return false
  const expected = sign(exp)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/* ------------------------------------------------------------------ 路由 */

/* ---------------- 评论 ---------------- */

const COMMENT_PREFIX = 'comments/'
export const AVATAR_IDS = [
  'cat',
  'rabbit',
  'panda',
  'fox',
  'sakura',
  'star',
  'clover',
  'penguin',
] as const

export interface Comment {
  id: string
  slug: string
  nickname: string
  avatar: string
  text: string
  createdAt: string
  replyTo?: string
}

const lastPostByIp = new Map<string, number>()

/** 访客上传头像：只接受小图，存到 avatars/ 下 */
async function saveVisitorAvatar(dataUrl: string): Promise<string | null> {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
  if (!m) return null
  const buf = Buffer.from(m[2], 'base64')
  if (!buf.length || buf.length > 400 * 1024) return null

  const ext = m[1] === 'image/png' ? 'png' : m[1] === 'image/webp' ? 'webp' : 'jpg'
  const fileName = `avatars/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const bt = blobToken()

  if (bt) {
    const { put } = await import('@vercel/blob')
    const res = await put(fileName, buf, {
      access: 'public',
      token: bt,
      contentType: m[1],
      addRandomSuffix: false,
    })
    return res.url
  }

  const dir = path.join(process.cwd(), 'public', 'uploads')
  await fs.mkdir(dir, { recursive: true })
  const local = fileName.replace('avatars/', '')
  await fs.writeFile(path.join(dir, local), buf)
  return `/uploads/${local}`
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

export async function readComments(slug: string): Promise<Comment[]> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '')
  if (!safeSlug) return []
  const bt = blobToken()
  if (bt) {
    const { list } = await import('@vercel/blob')
    const found = await list({ prefix: `${COMMENT_PREFIX}${safeSlug}/`, token: bt, limit: 500 })
    const rows = await Promise.all(
      found.blobs.map(async (b) => {
        try {
          const res = await fetch(b.url, { cache: 'no-store' })
          if (!res.ok) return null
          return (await res.json()) as Comment
        } catch {
          return null
        }
      }),
    )
    return (rows.filter(Boolean) as Comment[]).sort((a, b) =>
      a.createdAt < b.createdAt ? -1 : 1,
    )
  }
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), '.data', 'comments', `${safeSlug}.json`),
      'utf8',
    )
    return JSON.parse(raw) as Comment[]
  } catch {
    return []
  }
}

export async function addComment(input: {
  slug: string
  nickname: string
  avatar: string
  avatarData?: string
  text: string
  replyTo?: string
  ip?: string
}): Promise<{ ok: true; comment: Comment } | { ok: false; error: string }> {
  const slug = input.slug.replace(/[^a-zA-Z0-9_-]/g, '')
  if (!slug) return { ok: false, error: '文章不存在' }

  const nickname = cleanText(input.nickname, 20)
  const text = cleanText(input.text, 500)
  const isPreset = AVATAR_IDS.includes(input.avatar as (typeof AVATAR_IDS)[number])
  let avatar = isPreset
    ? input.avatar
    : /^https?:\/\/[^\s]+$/.test(input.avatar) || input.avatar.startsWith('/uploads/')
      ? input.avatar
      : 'cat'

  if (!nickname) return { ok: false, error: '请填昵称' }
  if (text.length < 1) return { ok: false, error: '留言不能为空' }

  // 访客自己上传的头像：先存图，再用它的地址
  if (input.avatarData) {
    const uploaded = await saveVisitorAvatar(input.avatarData)
    if (!uploaded) return { ok: false, error: '头像图片太大或格式不支持' }
    avatar = uploaded
  }

  // 简单限流：同一 IP 30 秒一条（本地开发没有 IP，跳过）
  const ip = input.ip || ''
  const now = Date.now()
  if (ip) {
    const last = lastPostByIp.get(ip) ?? 0
    if (now - last < 30_000) {
      return { ok: false, error: '发得太快了，30 秒后再试' }
    }
    lastPostByIp.set(ip, now)
  }

  const comment: Comment = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    slug,
    nickname,
    avatar,
    text,
    createdAt: new Date(now).toISOString(),
    ...(input.replyTo ? { replyTo: cleanText(input.replyTo, 40) } : {}),
  }

  const bt = blobToken()
  if (bt) {
    const { put } = await import('@vercel/blob')
    await put(`${COMMENT_PREFIX}${slug}/${comment.id}.json`, JSON.stringify(comment), {
      access: 'public',
      token: bt,
      contentType: 'application/json',
      addRandomSuffix: false,
    })
  } else {
    const dir = path.join(process.cwd(), '.data', 'comments')
    await fs.mkdir(dir, { recursive: true })
    const file = path.join(dir, `${slug}.json`)
    let list: Comment[] = []
    try {
      list = JSON.parse(await fs.readFile(file, 'utf8'))
    } catch {
      list = []
    }
    list.push(comment)
    await fs.writeFile(file, JSON.stringify(list), 'utf8')
  }

  return { ok: true, comment }
}

export async function readAllComments(): Promise<Comment[]> {
  const bt = blobToken()
  if (bt) {
    const { list } = await import('@vercel/blob')
    const found = await list({ prefix: COMMENT_PREFIX, token: bt, limit: 500 })
    const rows = await Promise.all(
      found.blobs.map(async (b) => {
        try {
          const res = await fetch(b.url, { cache: 'no-store' })
          if (!res.ok) return null
          return (await res.json()) as Comment
        } catch {
          return null
        }
      }),
    )
    return (rows.filter(Boolean) as Comment[]).sort((a, b) =>
      a.createdAt < b.createdAt ? 1 : -1,
    )
  }
  try {
    const dir = path.join(process.cwd(), '.data', 'comments')
    const files = await fs.readdir(dir)
    const all: Comment[] = []
    for (const file of files) {
      if (!file.endsWith('.json')) continue
      try {
        all.push(...(JSON.parse(await fs.readFile(path.join(dir, file), 'utf8')) as Comment[]))
      } catch {
        /* 跳过坏文件 */
      }
    }
    return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  } catch {
    return []
  }
}

export async function deleteComment(slug: string, id: string): Promise<boolean> {  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '')
  if (!safeSlug || !id) return false
  const bt = blobToken()
  if (bt) {
    const { list, del } = await import('@vercel/blob')
    const found = await list({ prefix: `${COMMENT_PREFIX}${safeSlug}/${id}`, token: bt, limit: 10 })
    if (!found.blobs.length) return false
    await del(found.blobs.map((b) => b.url), { token: bt })
    return true
  }
  const file = path.join(process.cwd(), '.data', 'comments', `${safeSlug}.json`)
  try {
    const list = JSON.parse(await fs.readFile(file, 'utf8')) as Comment[]
    const next = list.filter((c) => c.id !== id)
    await fs.writeFile(file, JSON.stringify(next), 'utf8')
    return next.length !== list.length
  } catch {
    return false
  }
}

interface Req {
  method: string
  path: string
  body: any
  cookie?: string
  query?: Record<string, string | string[] | undefined>
  ip?: string
}

export async function handle(req: Req): Promise<Result> {
  const { method, path: route } = req

  if (route === '/api/content' && method === 'GET') {
    const doc = await readDoc()
    if (!isAuthed(req.cookie)) {
      const { projects: _hidden, ...rest } = doc
      return { status: 200, body: rest }
    }
    return { status: 200, body: doc }
  }

  // 作品列表：仅开发者可见
  if (route === '/api/projects' && method === 'GET') {
    if (!isAuthed(req.cookie)) return { status: 401, body: { error: '未登录' } }
    const doc = await readDoc()
    const projects = doc.projects?.length ? doc.projects : DEFAULT_PROJECTS
    return { status: 200, body: { projects } }
  }

  if (route === '/api/login' && method === 'POST') {
    const password = String(req.body?.password ?? '')
    const ok = await verifyPassword(password)
    if (!ok) return { status: 401, body: { error: '密码不对' } }
    return { status: 200, body: { ok: true }, cookies: [makeCookie()] }
  }

  if (route === '/api/logout' && method === 'POST') {
    return { status: 200, body: { ok: true }, cookies: [clearCookie()] }
  }

  if (route === '/api/session' && method === 'GET') {
    return { status: 200, body: { authed: isAuthed(req.cookie) } }
  }

  if (route.startsWith('/api/admin/') && !isAuthed(req.cookie)) {
    return { status: 401, body: { error: '未登录' } }
  }

  if (route === '/api/admin/doc' && method === 'PUT') {
    const site = req.body?.site
    const articles = req.body?.articles
    if (!site || !Array.isArray(articles)) {
      return { status: 400, body: { error: '数据格式不对' } }
    }
    const projects = Array.isArray(req.body?.projects) ? (req.body.projects as Project[]) : undefined
    const doc: Doc = { site, articles, projects, updatedAt: new Date().toISOString() }
    return { status: 200, body: await writeDoc(doc) }
  }

  if (route === '/api/admin/upload' && method === 'POST') {
    try {
      const result = await saveImage(
        String(req.body?.dataUrl ?? ''),
        String(req.body?.name ?? 'image'),
      )
      return { status: 200, body: result }
    } catch (error) {
      return { status: 400, body: { error: (error as Error).message } }
    }
  }

  // ---------- 评论 ----------
  if (route === '/api/comments' && method === 'GET') {
    const raw = req.query?.slug
    const slug = Array.isArray(raw) ? raw[0] : String(raw ?? '')
    if (!slug) return { status: 400, body: { error: '缺少 slug' } }
    return { status: 200, body: { comments: await readComments(slug) } }
  }

  if (route === '/api/comments' && method === 'POST') {
    const result = await addComment({
      slug: String(req.body?.slug ?? ''),
      nickname: String(req.body?.nickname ?? ''),
      avatar: String(req.body?.avatar ?? ''),
      avatarData: req.body?.avatarData ? String(req.body.avatarData) : undefined,
      text: String(req.body?.text ?? ''),
      replyTo: req.body?.replyTo ? String(req.body.replyTo) : undefined,
      ip: req.ip,
    })
    if (!result.ok) return { status: 400, body: { error: result.error } }
    return { status: 200, body: { ok: true, comment: result.comment } }
  }

  // 删除评论（需登录）
  if (route === '/api/admin/comments' && method === 'DELETE') {
    const ok = await deleteComment(String(req.body?.slug ?? ''), String(req.body?.id ?? ''))
    if (!ok) return { status: 400, body: { error: '删除失败' } }
    return { status: 200, body: { ok: true } }
  }

  // 全部留言（需登录，后台管理用）
  if (route === '/api/admin/comments' && method === 'GET') {
    return { status: 200, body: { comments: await readAllComments() } }
  }

  // 修改后台密码（需已登录）
  if (route === '/api/admin/password' && method === 'POST') {
    const next = String(req.body?.newPassword ?? '')
    if (next.length < 6) return { status: 400, body: { error: '新密码至少 6 位' } }
    await writeAuthConfig(next)
    return { status: 200, body: { ok: true } }
  }

  return { status: 404, body: { error: 'Not Found' } }
}






