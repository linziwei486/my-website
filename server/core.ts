/**
 * 内容后台的核心逻辑（与框架无关）
 * - 存储：Vercel KV（Upstash REST）；本地无环境变量时降级为 .data/db.json
 * - 图片：Vercel Blob；本地降级写入 public/uploads
 * - 鉴权：ADMIN_PASSWORD + HMAC 签名 Cookie
 *
 * api/[...path].ts 与本地 Vite 中间件都调用这里的 handle()。
 */
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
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

export interface Doc {
  site: Site
  articles: Article[]
  updatedAt: string
}

export interface Result {
  status: number
  body: unknown
  cookies?: string[]
}

const DOC_KEY = 'lzw:doc'
const DOC_BLOB_PATH = 'content/doc.json'
const COOKIE = 'lzw_session'
const SESSION_DAYS = 7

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

/* ------------------------------------------------------------------ 存储 */

function kvBase(): string | undefined {
  return process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
}

function kvToken(): string | undefined {
  return process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
}

function localDocPath(): string {
  return path.join(process.cwd(), '.data', 'db.json')
}

async function redis(command: unknown[]): Promise<unknown> {
  const base = kvBase()!
  const token = kvToken()!
  const res = await fetch(base, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  })
  if (!res.ok) throw new Error(`KV ${res.status}: ${await res.text()}`)
  const json = (await res.json()) as { result?: unknown }
  return json.result
}

function blobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN
}

async function readDocFromBlob(token: string): Promise<Doc | null> {
  const { list } = await import('@vercel/blob')
  const found = await list({ prefix: DOC_BLOB_PATH, token, limit: 1 })
  const url = found.blobs[0]?.url
  if (!url) return null
  const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' })
  if (!res.ok) return null
  return (await res.json()) as Doc
}

async function writeDocToBlob(doc: Doc, token: string): Promise<void> {
  const { put } = await import('@vercel/blob')
  await put(DOC_BLOB_PATH, JSON.stringify(doc), {
    access: 'public',
    token,
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  })
}

export async function readDoc(): Promise<Doc> {
  try {
    const bt = blobToken()
    if (bt) {
      const doc = await readDocFromBlob(bt)
      return doc ?? defaultDoc()
    }
    if (kvBase() && kvToken()) {
      const raw = (await redis(['GET', DOC_KEY])) as string | null
      if (raw) return JSON.parse(raw) as Doc
      return defaultDoc()
    }
    const file = localDocPath()
    const raw = await fs.readFile(file, 'utf8')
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
    throw new Error('还没连接存储：请在 Vercel → Storage 创建 Blob 并连接本项目')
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

  const token = process.env.BLOB_READ_WRITE_TOKEN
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

  // 本地开发：写进 public/uploads，dev server 直接能访问
  if (process.env.VERCEL) {
    throw new Error('还没连接 Blob 存储：请在 Vercel → Storage 创建 Blob 并连接本项目')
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

function secret(): string {
  return process.env.SESSION_SECRET || `lzw-secret-${adminPassword()}`
}

function sign(value: string): string {
  return createHmac('sha256', secret()).update(value).digest('hex')
}

function makeCookie(): string {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  const value = `${exp}.${sign(String(exp))}`
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`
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

interface Req {
  method: string
  path: string
  body: any
  cookie?: string
}

export async function handle(req: Req): Promise<Result> {
  const { method, path: route } = req

  // 公开：站点内容
  if (route === '/api/content' && method === 'GET') {
    return { status: 200, body: await readDoc() }
  }

  if (route === '/api/login' && method === 'POST') {
    const password = String(req.body?.password ?? '')
    const expected = adminPassword()
    const ok =
      password.length === expected.length &&
      timingSafeEqual(Buffer.from(password), Buffer.from(expected))
    if (!ok) return { status: 401, body: { error: '密码不对' } }
    return { status: 200, body: { ok: true }, cookies: [makeCookie()] }
  }

  if (route === '/api/logout' && method === 'POST') {
    return { status: 200, body: { ok: true }, cookies: [clearCookie()] }
  }

  if (route === '/api/session' && method === 'GET') {
    return { status: 200, body: { authed: isAuthed(req.cookie) } }
  }

  // 需要登录
  if (route.startsWith('/api/admin/') && !isAuthed(req.cookie)) {
    return { status: 401, body: { error: '未登录' } }
  }

  if (route === '/api/admin/doc' && method === 'PUT') {
    const site = req.body?.site
    const articles = req.body?.articles
    if (!site || !Array.isArray(articles)) {
      return { status: 400, body: { error: '数据格式不对' } }
    }
    const doc: Doc = { site, articles, updatedAt: new Date().toISOString() }
    return { status: 200, body: await writeDoc(doc) }
  }

  if (route === '/api/admin/upload' && method === 'POST') {
    try {
      const result = await saveImage(String(req.body?.dataUrl ?? ''), String(req.body?.name ?? 'image'))
      return { status: 200, body: result }
    } catch (error) {
      return { status: 400, body: { error: (error as Error).message } }
    }
  }

  return { status: 404, body: { error: 'Not Found' } }
}
