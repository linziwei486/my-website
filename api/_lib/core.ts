/**
 * 鍐呭鍚庡彴鐨勬牳蹇冮€昏緫锛堜笌妗嗘灦鏃犲叧锛? * - 瀛樺偍锛歏ercel KV锛圲pstash REST锛夛紱鏈湴鏃犵幆澧冨彉閲忔椂闄嶇骇涓?.data/db.json
 * - 鍥剧墖锛歏ercel Blob锛涙湰鍦伴檷绾у啓鍏?public/uploads
 * - 閴存潈锛欰DMIN_PASSWORD + HMAC 绛惧悕 Cookie
 *
 * api/[...path].ts 涓庢湰鍦?Vite 涓棿浠堕兘璋冪敤杩欓噷鐨?handle()銆? */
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
const COOKIE = 'lzw_session'
const SESSION_DAYS = 7

const defaultDoc = (): Doc => ({
  site: {
    title: '鏋楁鍞?,
    tagline: '鍦ㄦ惌鑷繁鐨勭綉绔欍€傝繖閲岃褰曟垜鐨勫涔犮€侀」鐩紝鍜屼竴浜涜繕娌℃兂鏄庣櫧鐨勫ソ濂囧績銆?,
    about: '',
    email: '914338695@qq.com',
    github: 'https://github.com/linziwei486',
  },
  articles: [],
  updatedAt: new Date().toISOString(),
})

/* ------------------------------------------------------------------ 瀛樺偍 */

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
  const found = await list({ prefix: 'content/doc-', token, limit: 100 })
  if (!found.blobs.length) return null
  // 鎸変笂浼犳椂闂村彇鏈€鏂扮殑涓€浠斤紙姣忔鍐欏叆閮芥槸鏂版枃浠跺悕锛屽ぉ鐒剁粫杩?CDN 缂撳瓨锛?  const newest = [...found.blobs].sort((a, b) =>
    a.uploadedAt < b.uploadedAt ? 1 : a.uploadedAt > b.uploadedAt ? -1 : 0,
  )[0]
  const res = await fetch(newest.url, { cache: 'no-store' })
  if (!res.ok) return null
  return (await res.json()) as Doc
}

async function writeDocToBlob(doc: Doc, token: string): Promise<void> {
  const { put, list, del } = await import('@vercel/blob')
  await put(`content/doc-${Date.now()}.json`, JSON.stringify(doc), {
    access: 'public',
    token,
    contentType: 'application/json',
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  })
  // 鍙繚鐣欐渶杩?5 浠斤紝閬垮厤鏃犻檺鍫嗙Н
  try {
    const found = await list({ prefix: 'content/doc-', token, limit: 100 })
    const sorted = [...found.blobs].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1))
    const stale = sorted.slice(5).map((b) => b.url)
    if (stale.length) await del(stale, { token })
  } catch {
    // 娓呯悊澶辫触涓嶅奖鍝嶄繚瀛?  }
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
    throw new Error('杩樻病杩炴帴瀛樺偍锛氳鍦?Vercel 鈫?Storage 鍒涘缓 Blob 骞惰繛鎺ユ湰椤圭洰')
  }
  const file = localDocPath()
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, JSON.stringify(next, null, 2), 'utf8')
  return next
}

/* ------------------------------------------------------------------ 鍥剧墖 */

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function saveImage(
  dataUrl: string,
  baseName: string,
): Promise<{ url: string; local: boolean }> {
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(dataUrl)
  if (!match) throw new Error('鍥剧墖鏍煎紡涓嶅')
  const mime = match[1].toLowerCase()
  if (!ALLOWED.includes(mime)) throw new Error('鍙敮鎸?jpg / png / webp / gif')
  const buffer = Buffer.from(match[2], 'base64')
  if (buffer.byteLength > 4 * 1024 * 1024) throw new Error('鍥剧墖瓒呰繃 4MB')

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

  // 鏈湴寮€鍙戯細鍐欒繘 public/uploads锛宒ev server 鐩存帴鑳借闂?  if (process.env.VERCEL) {
    throw new Error('杩樻病杩炴帴 Blob 瀛樺偍锛氳鍦?Vercel 鈫?Storage 鍒涘缓 Blob 骞惰繛鎺ユ湰椤圭洰')
  }
  const dir = path.join(process.cwd(), 'public', 'uploads')
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, filename), buffer)
  return { url: `/uploads/${filename}`, local: true }
}

/* ------------------------------------------------------------------ 閴存潈 */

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

/* ------------------------------------------------------------------ 璺敱 */

interface Req {
  method: string
  path: string
  body: any
  cookie?: string
}

export async function handle(req: Req): Promise<Result> {
  const { method, path: route } = req

  // 鍏紑锛氱珯鐐瑰唴瀹?  if (route === '/api/content' && method === 'GET') {
    return { status: 200, body: await readDoc() }
  }

  if (route === '/api/login' && method === 'POST') {
    const password = String(req.body?.password ?? '')
    const expected = adminPassword()
    const ok =
      password.length === expected.length &&
      timingSafeEqual(Buffer.from(password), Buffer.from(expected))
    if (!ok) return { status: 401, body: { error: '瀵嗙爜涓嶅' } }
    return { status: 200, body: { ok: true }, cookies: [makeCookie()] }
  }

  if (route === '/api/logout' && method === 'POST') {
    return { status: 200, body: { ok: true }, cookies: [clearCookie()] }
  }

  if (route === '/api/session' && method === 'GET') {
    return { status: 200, body: { authed: isAuthed(req.cookie) } }
  }

  // 闇€瑕佺櫥褰?  if (route.startsWith('/api/admin/') && !isAuthed(req.cookie)) {
    return { status: 401, body: { error: '鏈櫥褰? } }
  }

  if (route === '/api/admin/doc' && method === 'PUT') {
    const site = req.body?.site
    const articles = req.body?.articles
    if (!site || !Array.isArray(articles)) {
      return { status: 400, body: { error: '鏁版嵁鏍煎紡涓嶅' } }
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

