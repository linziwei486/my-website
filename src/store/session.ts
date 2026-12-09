import { ref } from 'vue'

/** 开发者登录状态（全站共用一份） */
export const authed = ref(false)
export const checking = ref(true)

let loaded = false

export async function checkSession(force = false): Promise<boolean> {
  if (loaded && !force) return authed.value
  try {
    const res = await fetch('/api/session', { cache: 'no-store' })
    const data = (await res.json()) as { authed?: boolean }
    authed.value = Boolean(data.authed)
  } catch {
    authed.value = false
  } finally {
    loaded = true
    checking.value = false
  }
  return authed.value
}

export async function login(password: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      return { ok: false, error: data.error ?? '密码不对' }
    }
    authed.value = true
    loaded = true
    return { ok: true }
  } catch {
    return { ok: false, error: '网络异常，稍后再试' }
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch('/api/logout', { method: 'POST' })
  } catch {
    /* 忽略 */
  }
  authed.value = false
}
