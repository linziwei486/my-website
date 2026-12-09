import { handle } from './core.js'

/** Vercel Node 鍑芥暟涓庢湰鍦板紑鍙戝叡鐢ㄧ殑璇锋眰閫傞厤 */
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
        query: req.query,
        ip: String(
          req.headers?.['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '',
        ).split(',')[0],
      })

      if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store')
      res.status(result.status).json(result.body)
    } catch (error) {
      // 鎶婄湡瀹炲師鍥犲洖浼犲嚭鏉ワ紝閬垮厤鍙湅鍒?FUNCTION_INVOCATION_FAILED
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.status(500).json({
        error: (error as Error)?.message ?? 'unknown',
        stack: String((error as Error)?.stack ?? '').split('\n').slice(0, 5),
      })
    }
  }
}

