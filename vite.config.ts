import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

const port = Number(process.env.PORT) || 5173

export default defineConfig({
  // 相对路径：本地预览与任意子路径托管都能正确加载资源
  base: './',
  plugins: [
    react(),
    {
      // 去掉 script/link 的 crossorigin，使 file:// 本地预览也能加载模块与音频
      name: 'strip-crossorigin',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html.replace(/ crossorigin/g, '')
        },
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port,
    strictPort: true,
    allowedHosts: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globals: true,
  },
})
