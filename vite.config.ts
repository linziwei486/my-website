import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    watch: {
      // 编辑器保存时会先生成临时目录，忽略它们避免 watcher 崩溃（EBUSY）
      ignored: ['**/*.tmpdir/**', '**/.*.tmpdir/**'],
    },
  },
})
