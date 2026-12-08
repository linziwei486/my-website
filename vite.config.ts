import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin, type ViteDevServer } from 'vite'
import { execSync } from 'node:child_process'
import type { IncomingMessage } from 'node:http'

/** 构建信息：注入到前端 */
function gitShortSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
}

/** 本地开发时提供和线上一致的 /api/*（复用 server/core.ts 的逻辑） */
function apiDevPlugin(): Plugin {
  return {
    name: 'local-api',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res, next) => {
        const url = req.url ?? '/'
        if (!url.startsWith('/api/')) return next()
        try {
          const body = await readBody(req)
          const mod = await server.ssrLoadModule('/server/core.ts')
          const result = await mod.handle({
            method: String(req.method ?? 'GET').toUpperCase(),
            path: new URL(url, 'http://localhost').pathname,
            body,
            cookie: req.headers.cookie,
          })
          if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies)
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.statusCode = result.status
          res.end(JSON.stringify(result.body))
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: (error as Error).message }))
        }
      })
    },
  }
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) return resolve(undefined)
      try {
        resolve(JSON.parse(raw))
      } catch {
        resolve(undefined)
      }
    })
    req.on('error', () => resolve(undefined))
  })
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), apiDevPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __COMMIT__: JSON.stringify(gitShortSha()),
  },
  server: {
    watch: {
      // 编辑器保存时会先生成临时目录，忽略它们避免 watcher 崩溃（EBUSY）
      ignored: ['**/*.tmpdir/**', '**/.*.tmpdir/**'],
    },
  },
})
