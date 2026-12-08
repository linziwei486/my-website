/** 上传前在浏览器里压缩图片，减少流量（你的网络跨境很慢，这一步很关键） */
export async function compressImage(
  file: File,
  maxSide = 1600,
  quality = 0.82,
): Promise<{ dataUrl: string; name: string }> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('浏览器不支持图片处理')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close?.()

  const isPng = file.type === 'image/png'
  const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality)
  const base = file.name.replace(/\.[^.]+$/, '').toLowerCase()
  return { dataUrl, name: base || 'image' }
}
