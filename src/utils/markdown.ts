import { marked } from 'marked'

marked.setOptions({
  gfm: true,
  breaks: true,
})

/** 把 Markdown 渲染成 HTML（内容只由站长自己录入，按可信内容处理） */
export function renderMarkdown(source: string | undefined | null): string {
  if (!source) return ''
  return marked.parse(source, { async: false }) as string
}
