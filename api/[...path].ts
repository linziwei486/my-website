import { handle } from '../server/core'

/**
 * 唯一的 API 入口（Vercel Node 函数，捕获 /api/* 的全部路径）。
 * 本地开发由 server/devPlugin.ts 用同一份 handle() 逻辑提供。
 */
export default async function handler(req: any, res: any) {
  const url = new URL(req.url ?? '/', `http://${req.headers?.host ?? 'localhost'}`)
  let body: unknown = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      body = undefined
    }
  }

  const result = await handle({
    method: String(req.method ?? 'GET').toUpperCase(),
    path: url.pathname,
    body,
    cookie: req.headers?.cookie,
  })

  if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.status(result.status).json(result.body)
}
