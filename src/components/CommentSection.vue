<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AvatarCropper from './AvatarCropper.vue'

interface Comment {
  id: string
  slug: string
  nickname: string
  avatar: string
  text: string
  createdAt: string
  replyTo?: string
}

const props = defineProps<{ slug: string }>()

/** 可选头像：id + emoji + 渐变 */
const AVATARS = [
  { id: 'cat', emoji: '🐱', grad: 'linear-gradient(135deg,#ffb3d1,#ff7ab0)' },
  { id: 'rabbit', emoji: '🐰', grad: 'linear-gradient(135deg,#ffe0ef,#ffb3d1)' },
  { id: 'panda', emoji: '🐼', grad: 'linear-gradient(135deg,#d8d4ff,#a897ff)' },
  { id: 'fox', emoji: '🦊', grad: 'linear-gradient(135deg,#ffd0a8,#ff9d6b)' },
  { id: 'sakura', emoji: '🌸', grad: 'linear-gradient(135deg,#ffc6e0,#ff8fbe)' },
  { id: 'star', emoji: '⭐', grad: 'linear-gradient(135deg,#ffe9a8,#ffc857)' },
  { id: 'clover', emoji: '🍀', grad: 'linear-gradient(135deg,#b6f0c9,#5fd68a)' },
  { id: 'penguin', emoji: '🐧', grad: 'linear-gradient(135deg,#b8dcff,#6aa9ef)' },
]

const comments = ref<Comment[]>([])
const loading = ref(true)
const sending = ref(false)
const error = ref('')
const okTip = ref('')

const nickname = ref('')
const avatar = ref('cat')
const text = ref('')
const replyTo = ref('')
/** 待上传的自定义头像（裁剪后的 dataURL） */
const pendingAvatar = ref('')
const cropSrc = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const avatarMap = computed(() =>
  Object.fromEntries(AVATARS.map((a) => [a.id, a])) as Record<string, (typeof AVATARS)[number]>,
)

function isPhoto(id: string): boolean {
  return id.startsWith('http') || id.startsWith('/uploads/')
}

function avatarOf(id: string) {
  return avatarMap.value[id] ?? AVATARS[0]
}

/** 相册选图 */
function onPickFile(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    cropSrc.value = String(reader.result ?? '')
  }
  reader.readAsDataURL(file)
}

function onCropped(dataUrl: string): void {
  pendingAvatar.value = dataUrl
  avatar.value = dataUrl
  cropSrc.value = ''
}

/** 本地记住昵称和头像 */
onMounted(() => {
  try {
    nickname.value = localStorage.getItem('lzw:nick') ?? ''
    const a = localStorage.getItem('lzw:avatar')
    if (a) avatar.value = a
  } catch {
    /* 忽略 */
  }
  void load()
})

watch(
  () => props.slug,
  () => void load(),
)

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(`/api/comments?slug=${encodeURIComponent(props.slug)}`, {
      cache: 'no-store',
    })
    if (!res.ok) throw new Error('评论加载失败')
    const data = (await res.json()) as { comments: Comment[] }
    comments.value = data.comments ?? []
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function submit(): Promise<void> {
  if (sending.value) return
  error.value = ''
  okTip.value = ''
  if (!nickname.value.trim()) {
    error.value = '先给自己起个昵称吧'
    return
  }
  if (!text.value.trim()) {
    error.value = '写点什么再发'
    return
  }
  sending.value = true
  try {
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: props.slug,
        nickname: nickname.value.trim(),
        avatar: isPhoto(avatar.value) ? avatar.value : avatar.value,
        avatarData: pendingAvatar.value || undefined,
        text: text.value.trim(),
        replyTo: replyTo.value || undefined,
      }),
    })
    const data = (await res.json().catch(() => ({}))) as { error?: string; comment?: Comment }
    if (!res.ok) throw new Error(data.error ?? '发送失败')
    const saved = data.comment as Comment
    comments.value.push(saved)
    pendingAvatar.value = ''
    if (saved.avatar) avatar.value = saved.avatar
    text.value = ''
    replyTo.value = ''
    okTip.value = '留言成功 ✦'
    setTimeout(() => (okTip.value = ''), 2600)
    try {
      localStorage.setItem('lzw:nick', nickname.value.trim())
      localStorage.setItem('lzw:avatar', avatar.value)
    } catch {
      /* 忽略 */
    }
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    sending.value = false
  }
}

function pickAvatar(id: string): void {
  avatar.value = id
  try {
    localStorage.setItem('lzw:avatar', id)
  } catch {
    /* 忽略 */
  }
}

function startReply(comment: Comment): void {
  replyTo.value = comment.nickname
  document.getElementById('comment-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  const diff = Date.now() - d.getTime()
  if (diff < 60_000) return '刚刚'
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)} 小时前`
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
}
</script>

<template>
  <section id="comment-box" class="comments">
    <div class="comments__head">
      <h2>留言板</h2>
      <span class="comments__count">{{ comments.length }} 条</span>
    </div>

    <!-- 留言表单 -->
    <div class="form">
      <div class="form__row">
        <div
          class="form__avatar"
          :style="isPhoto(avatar) ? {} : { background: avatarOf(avatar).grad }"
        >
          <img v-if="isPhoto(avatar)" :src="avatar" alt="头像" />
          <span v-else>{{ avatarOf(avatar).emoji }}</span>
        </div>
        <input
          v-model="nickname"
          class="form__nick"
          type="text"
          maxlength="20"
          placeholder="昵称（会记住）"
          aria-label="昵称"
        />
      </div>

      <div class="form__avatars" role="radiogroup" aria-label="选择头像">
        <button
          v-for="item in AVATARS"
          :key="item.id"
          type="button"
          class="pick"
          :class="{ 'is-active': avatar === item.id }"
          :style="{ background: item.grad }"
          :aria-label="item.id"
          :aria-checked="avatar === item.id"
          role="radio"
          @click="pickAvatar(item.id)"
        >
          {{ item.emoji }}
        </button>
        <button type="button" class="pick pick--photo" title="从相册选图做头像" @click="fileInput?.click()">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <path
              fill="currentColor"
              d="M9 3a1 1 0 0 0-.86.5L7.4 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.4l-.74-1.5A1 1 0 0 0 15 3H9zm3 5.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
            />
          </svg>
        </button>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onPickFile" />
      </div>

      <div v-if="replyTo" class="form__reply">
        正在回复 <b>@{{ replyTo }}</b>
        <button type="button" @click="replyTo = ''">取消</button>
      </div>

      <textarea
        v-model="text"
        class="form__text"
        rows="3"
        maxlength="500"
        placeholder="说点什么吧…"
        aria-label="留言内容"
      ></textarea>

      <div class="form__foot">
        <span v-if="error" class="form__msg form__msg--error">{{ error }}</span>
        <span v-else-if="okTip" class="form__msg form__msg--ok">{{ okTip }}</span>
        <span v-else class="form__msg">{{ text.length }}/500</span>
        <button class="btn btn--primary" type="button" :disabled="sending" @click="submit">
          {{ sending ? '发送中…' : '发表留言' }}
        </button>
      </div>
    </div>

    <!-- 列表 -->
    <p v-if="loading" class="hint">正在加载留言…</p>
    <p v-else-if="!comments.length" class="hint">还没有人留言，来做第一个吧 ✦</p>

    <ul v-else class="list">
      <li v-for="item in comments" :key="item.id" class="item">
        <div
          class="item__avatar"
          :style="isPhoto(item.avatar) ? {} : { background: avatarOf(item.avatar).grad }"
        >
          <img v-if="isPhoto(item.avatar)" :src="item.avatar" alt="" class="item__photo" />
          <span v-else>{{ avatarOf(item.avatar).emoji }}</span>
        </div>
        <div class="item__main">
          <div class="item__top">
            <span class="item__nick">{{ item.nickname }}</span>
            <span v-if="item.replyTo" class="item__reply">回复 @{{ item.replyTo }}</span>
            <time class="item__time">{{ formatTime(item.createdAt) }}</time>
          </div>
          <p class="item__text">{{ item.text }}</p>
          <button class="item__btn" type="button" @click="startReply(item)">回复</button>
        </div>
      </li>
    </ul>
  </section>
  <AvatarCropper v-if="cropSrc" :src="cropSrc" @confirm="onCropped" @cancel="cropSrc = ''" />
</template>

<style scoped>
.form__avatar img,
.item__photo {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

.pick--photo {
  background: #fff;
  border: 2px dashed var(--border-strong);
  color: var(--accent);
  display: grid;
  place-items: center;
}

.pick--photo:hover {
  border-color: var(--accent);
}
.comments {
  margin-top: 48px;
  padding-top: 28px;
  border-top: 1px dashed var(--border-strong);
}

.comments__head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 16px;
}

.comments__head h2 {
  font-size: 20px;
}

.comments__head h2::before {
  content: '✦';
  margin-right: 8px;
  font-size: 14px;
  color: var(--accent);
  vertical-align: 2px;
}

.comments__count {
  font-size: 13px;
  color: var(--text-muted);
}

/* 表单 */
.form {
  padding: 16px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
}

.form__row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.form__avatar {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 20px;
  box-shadow: 0 4px 12px rgba(255, 92, 157, 0.24);
}

.form__nick {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: #fff;
  font-size: 14px;
  font-family: inherit;
  color: var(--text);
}

.form__nick:focus {
  outline: none;
  border-color: var(--accent);
}

.form__avatars {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.pick {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 2px solid transparent;
  font-size: 17px;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.pick:hover {
  transform: scale(1.1);
}

.pick.is-active {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px #fff, 0 0 0 3px rgba(255, 92, 157, 0.35);
}

.form__reply {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 13px;
  color: var(--text-muted);
}

.form__reply b {
  color: var(--accent);
}

.form__reply button {
  border: none;
  background: none;
  color: var(--accent-2);
  font-size: 12.5px;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
}

.form__text {
  width: 100%;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: #fff;
  font-size: 14px;
  line-height: 1.7;
  font-family: inherit;
  color: var(--text);
  resize: vertical;
}

.form__text:focus {
  outline: none;
  border-color: var(--accent);
}

.form__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}

.form__msg {
  font-size: 12.5px;
  color: var(--text-muted);
}

.form__msg--error {
  color: #e5484d;
}

.form__msg--ok {
  color: var(--accent);
}

/* 列表 */
.list {
  list-style: none;
  margin: 20px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.item {
  display: flex;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--border);
}

.item__avatar {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 19px;
}

.item__main {
  flex: 1;
  min-width: 0;
}

.item__top {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.item__nick {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
}

.item__reply {
  font-size: 12px;
  color: var(--accent-2);
}

.item__time {
  font-size: 12px;
  color: var(--text-muted);
  margin-left: auto;
}

.item__text {
  margin: 6px 0 0;
  font-size: 14.5px;
  line-height: 1.75;
  color: #4a4460;
  white-space: pre-wrap;
  word-break: break-word;
}

.item__btn {
  margin-top: 6px;
  border: none;
  background: none;
  padding: 0;
  font-size: 12.5px;
  color: var(--text-muted);
  cursor: pointer;
}

.item__btn:hover {
  color: var(--accent);
}

.hint {
  margin: 20px 0 0;
  font-size: 14px;
  color: var(--text-muted);
}

@media (max-width: 560px) {
  .form__avatars {
    gap: 6px;
  }

  .pick {
    width: 32px;
    height: 32px;
    font-size: 15px;
  }

  .item {
    padding: 12px;
  }
}
</style>



