<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{ src: string }>()
const emit = defineEmits<{
  (e: 'confirm', dataUrl: string): void
  (e: 'cancel'): void
}>()

const STAGE = 280 // 取景框直径（px）
const OUTPUT = 400 // 输出尺寸（px）

const stageEl = ref<HTMLDivElement | null>(null)
const imgEl = ref<HTMLImageElement | null>(null)

const natural = ref({ w: 0, h: 0 })
const scale = ref(1) // 相对「铺满取景框」的倍数
const offset = ref({ x: 0, y: 0 }) // 图片中心相对取景框中心的偏移
const ready = ref(false)
const dragging = ref(false)
const dragStart = ref({ x: 0, y: 0, ox: 0, oy: 0 })

/** 铺满取景框时的基准尺寸 */
const base = computed(() => {
  const { w, h } = natural.value
  if (!w || !h) return { w: 0, h: 0 }
  const k = Math.max(STAGE / w, STAGE / h)
  return { w: w * k, h: h * k }
})

const shown = computed(() => ({
  w: base.value.w * scale.value,
  h: base.value.h * scale.value,
}))

const imgStyle = computed(() => ({
  width: `${shown.value.w}px`,
  height: `${shown.value.h}px`,
  left: `${STAGE / 2 + offset.value.x - shown.value.w / 2}px`,
  top: `${STAGE / 2 + offset.value.y - shown.value.h / 2}px`,
}))

/** 限制偏移，保证圆形区域不被露白 */
function clampOffset(): void {
  const maxX = Math.max(0, (shown.value.w - STAGE) / 2)
  const maxY = Math.max(0, (shown.value.h - STAGE) / 2)
  offset.value.x = Math.min(maxX, Math.max(-maxX, offset.value.x))
  offset.value.y = Math.min(maxY, Math.max(-maxY, offset.value.y))
}

function onImgLoad(e: Event): void {
  const img = e.target as HTMLImageElement
  natural.value = { w: img.naturalWidth, h: img.naturalHeight }
  scale.value = 1
  offset.value = { x: 0, y: 0 }
  ready.value = true
}

function onPointerDown(e: PointerEvent): void {
  if (!ready.value) return
  dragging.value = true
  dragStart.value = { x: e.clientX, y: e.clientY, ox: offset.value.x, oy: offset.value.y }
  stageEl.value?.setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!dragging.value) return
  offset.value.x = dragStart.value.ox + (e.clientX - dragStart.value.x)
  offset.value.y = dragStart.value.oy + (e.clientY - dragStart.value.y)
  clampOffset()
}

function onPointerUp(): void {
  dragging.value = false
}

function onZoom(e: Event): void {
  const v = Number((e.target as HTMLInputElement).value)
  scale.value = v
  clampOffset()
}

function onWheel(e: WheelEvent): void {
  e.preventDefault()
  const next = scale.value + (e.deltaY < 0 ? 0.06 : -0.06)
  scale.value = Math.min(3, Math.max(1, Number(next.toFixed(2))))
  clampOffset()
}

/** 把当前取景框内容画到 400×400 画布 */
function confirm(): void {
  const img = imgEl.value
  if (!img || !ready.value) return

  const ratio = natural.value.w / shown.value.w // 显示像素 → 原图像素
  const left = STAGE / 2 + offset.value.x - shown.value.w / 2
  const top = STAGE / 2 + offset.value.y - shown.value.h / 2

  const sx = (0 - left) * ratio
  const sy = (0 - top) * ratio
  const size = STAGE * ratio

  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT
  canvas.height = OUTPUT
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, size, size, 0, 0, OUTPUT, OUTPUT)
  emit('confirm', canvas.toDataURL('image/jpeg', 0.88))
}

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') emit('cancel')
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
onMounted(() => {
  document.body.style.overflow = 'hidden'
})
</script>

<template>
  <Teleport to="body">
    <div class="overlay" @click.self="emit('cancel')">
      <div class="box" role="dialog" aria-modal="true" aria-label="裁剪头像">
        <h3>裁剪头像</h3>
        <p class="tip">拖动调整位置，拖动滑块缩放</p>

        <div
          ref="stageEl"
          class="stage"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @wheel="onWheel"
        >
          <img ref="imgEl" :src="src" :style="imgStyle" alt="" @load="onImgLoad" draggable="false" />
          <div class="mask"></div>
          <div class="ring"></div>
        </div>

        <label class="zoom">
          <span>缩放</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            :value="scale"
            aria-label="缩放"
            @input="onZoom"
          />
        </label>

        <div class="actions">
          <button class="btn btn--ghost" type="button" @click="emit('cancel')">取消</button>
          <button class="btn" type="button" :disabled="!ready" @click="confirm">使用这张</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(30, 20, 40, 0.42);
  backdrop-filter: blur(6px);
}

.box {
  width: min(380px, 100%);
  padding: 22px;
  border-radius: 22px;
  background: #fff;
  border: 1px solid rgba(255, 92, 157, 0.22);
  box-shadow: 0 30px 80px rgba(70, 30, 90, 0.3);
  text-align: center;
}

h3 {
  margin: 0 0 4px;
  font-size: 17px;
}

.tip {
  margin: 0 0 16px;
  font-size: 12.5px;
  color: var(--text-muted);
}

.stage {
  position: relative;
  width: 280px;
  height: 280px;
  margin: 0 auto;
  border-radius: 50%;
  overflow: hidden;
  background: #f4f0f8;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.stage:active {
  cursor: grabbing;
}

.stage img {
  position: absolute;
  transform: none;
  pointer-events: none;
  -webkit-user-drag: none;
}

.mask {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow: 0 0 0 999px rgba(20, 14, 28, 0.45) inset;
  pointer-events: none;
}

.ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 0 1px rgba(255, 92, 157, 0.5) inset;
  pointer-events: none;
}

.zoom {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 18px 4px 16px;
  font-size: 12.5px;
  color: var(--text-muted);
}

.zoom input[type='range'] {
  flex: 1;
  accent-color: var(--accent);
}

.actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>

