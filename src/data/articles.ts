export interface Article {
  slug: string
  title: string
  date: string
  tags: string[]
  summary: string
  /** 目前用段落数组占位，后续会替换成 content/ 下面的 Markdown 解析结果 */
  body: string[]
}

/**
 * 文章数据。
 * 示例文章已全部清空，之后在这里（或换成 Markdown 文件）添加自己的内容。
 */
export const articles: Article[] = []

export function findArticle(slug: string): Article | undefined {
  return articles.find((item) => item.slug === slug)
}

export function latestArticles(count = 3): Article[] {
  return [...articles]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, count)
}
