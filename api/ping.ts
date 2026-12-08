export default async function handler(_req: any, res: any) {
  const info = {
    ok: true,
    node: process.version,
    env: {
      hasBlobToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      hasAdminPassword: Boolean(process.env.ADMIN_PASSWORD),
      hasSessionSecret: Boolean(process.env.SESSION_SECRET),
      kv: Boolean(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL),
    },
    time: new Date().toISOString(),
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.status(200).json(info)
}

