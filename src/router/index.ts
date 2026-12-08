import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

import HomeView from '../pages/HomeView.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: '林梓唯 · 学习与作品' },
  },
  {
    path: '/articles',
    name: 'articles',
    component: () => import('../pages/ArticlesView.vue'),
    meta: { title: '文章 · 林梓唯' },
  },
  {
    path: '/articles/:slug',
    name: 'article',
    component: () => import('../pages/ArticleView.vue'),
    meta: { title: '文章 · 林梓唯' },
  },
  {
    path: '/projects',
    name: 'projects',
    component: () => import('../pages/ProjectsView.vue'),
    meta: { title: '作品 · 林梓唯' },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('../pages/AboutView.vue'),
    meta: { title: '关于 · 林梓唯' },
  },
  {
    // 内容后台：不在导航里露出，任何设备访问 /admin 输入密码即可
    path: '/admin',
    name: 'admin',
    component: () => import('../pages/AdminView.vue'),
    meta: { title: '内容后台 · 林梓唯' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../pages/NotFoundView.vue'),
    meta: { title: '页面不存在 · 林梓唯' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

router.afterEach((to) => {
  const title = to.meta.title
  document.title = typeof title === 'string' ? title : '林梓唯 · 学习与作品'
})

export default router
