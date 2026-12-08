import { handle } from './core'

/** Vercel Node 函数与本地开发共用的请求适配 */
export function makeHandler(route: string) {
  return async function handler(req: any, res: any) {
    try {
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
        path: route,
        body,
        cookie: req.headers?.cookie,
      })

      if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store')
      res.status(result.status).json(result.body)
    } catch (error) {
      // 把真实原因回传出来，避免只看到 FUNCTION_INVOCATION_FAILED
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.status(500).json({
        error: (error as Error)?.message ?? 'unknown',
        stack: String((error as Error)?.stack ?? '').split('\n').slice(0, 5),
      })
    }
  }
}
