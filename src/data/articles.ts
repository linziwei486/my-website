export interface Article {
  slug: string
  title: string
  date: string
  tags: string[]
  summary: string
  /** 目前用段落数组占位，W2 会替换成 content/ 下面的 Markdown 解析结果 */
  body: string[]
}

export const articles: Article[] = [
  {
    slug: 'how-i-built-this-site',
    title: '这个网站是怎么搭起来的',
    date: '2026-11-20',
    tags: ['复盘', 'Vue'],
    summary:
      '从零代码博客翻车，到自己买域名、装环境、写代码、部署上线，记录这条路上真正卡住我的地方。',
    body: [
      '最开始我想走捷径：用 NotionNext 模板，Notion 写文章、GitHub 存代码、Vercel 一键部署。结果卡在环境变量上——那个 32 位的 NOTION_PAGE_ID 我找了很久，填进去网站还是显示模板作者的示例内容。',
      '后来我清理 Notion 数据时删掉了 Config 这一行，网站直接变成 Something went wrong，把回收站全部恢复也没救回来。那次之后我决定不再改别人的模板，自己从零搭。',
      '真正搭建的过程反而更清楚：在腾讯云买了 linziwei.com.cn，装 Node.js 和 VS Code，用 npm create vite 生成 Vue 3 + TypeScript 项目，改 App.vue 看到浏览器里的字变成自己的名字，再推到 GitHub、部署到 Vercel、绑定域名。',
      '踩的坑我都记着：Node 没装、PowerShell 禁止运行脚本、npm create 时没按 y、git 没配邮箱、push 卡在网络上最后用网页上传。这些坑写下来，就是这篇和后面两篇文章。',
    ],
  },
  {
    slug: 'vue-router-intro',
    title: 'Vue Router 入门：从单页到多页',
    date: '2026-12-01',
    tags: ['Vue', '前端'],
    summary:
      '一个页面变成五个页面，需要的不只是复制文件，而是一张路由表。记录我给网站装路由时搞清楚的概念。',
    body: [
      '一开始我的网站只有一个 App.vue，所有内容都堆在一个文件里。想加「文章」「关于」这些页面时，最直觉的做法是复制文件，但浏览器里并没有真正的多个网址——刷新一下就回到起点。',
      '路由解决的就是这件事：它把「网址」和「组件」对应起来。访问 /articles 就渲染文章列表组件，访问 /about 就渲染关于页组件，而整个应用仍然只加载一次。',
      'Vue Router 的核心是三个东西：createRouter 创建路由器、routes 数组描述网址与组件的对应关系、router-view 在页面中留出渲染位置。再配合 router-link 代替 a 标签，点击时不会整页刷新。',
      '我给自己定的规矩是：网址要能直接分享。所以文章详情页用 /articles/:slug 这种带参数的路由，别人把链接发给同学，打开就是同一篇文章。',
    ],
  },
  {
    slug: 'git-github-pitfalls',
    title: 'Git 与 GitHub：我踩过的 5 个坑',
    date: '2026-12-03',
    tags: ['Git', '工具'],
    summary:
      '从「git 不是内部或外部命令」到「push 一直没反应」，把这几个坑和解决办法整理成一份自查清单。',
    body: [
      '坑一：git 不是内部或外部命令。原因是电脑上根本没装 Git，去 git-scm.com 下载安装，装完必须重启 VS Code，否则新终端里仍然找不到。',
      '坑二：unable to auto-detect email address。提交时必须知道你是谁，先配置 git config --global user.name 和 user.email，再 commit。',
      '坑三：src refspec main does not match any。因为前面的 commit 失败了，本地压根没有提交记录，自然没有 main 分支可以推。按顺序把 add、commit、branch、push 重来一遍即可。',
      '坑四：git push 之后没有任何输出。多数时候不是出错，而是在等网络或等登录凭据。国内网络下可以给仓库单独配置推送地址，或者临时改用网页上传文件。',
      '坑五：网页上传时把 node_modules 一起拖进去。那个文件夹几万个文件，上传必定卡死。上传前只选源码目录，node_modules 由 npm install 重新生成。',
    ],
  },
]

export function findArticle(slug: string): Article | undefined {
  return articles.find((item) => item.slug === slug)
}

export function latestArticles(count = 3): Article[] {
  return [...articles]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, count)
}
