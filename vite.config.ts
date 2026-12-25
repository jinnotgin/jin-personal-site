import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type UserConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

import { contentSlugs } from './ssg-routes'
import { contentAssetFileName } from './src/lib/buildAssetNames'

interface ViteSsgConfig extends UserConfig {
  ssgOptions: {
    script: string
    formatting: string
    includedRoutes: (paths: string[]) => string[]
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_COMMIT__: JSON.stringify(process.env.CF_PAGES_COMMIT_SHA ?? ''),
    __APP_BUILT_AT__: JSON.stringify(process.env.CF_PAGES_COMMIT_SHA ? new Date().toISOString() : ''),
  },
  plugins: [
    vue(),
    vueJsx(),
    vueDevTools(),
  ],
  server: {
    port: 5465,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        assetFileNames: contentAssetFileName,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@generated': fileURLToPath(new URL('./.generated', import.meta.url)),
    },
  },
  ssgOptions: {
    script: 'async',
    formatting: 'minify',
    includedRoutes(paths: string[]) {
      const projectSlugs = contentSlugs('projects')
      const writingSlugs = contentSlugs('writing')

      const skipPatterns = new Set([
        '/projects/promptpal-transcribe',
        '/tools/:slug',
        '/workbench',
        '/workbench/:slug',
        '/:pathMatch(.*)*',
      ])

      // 404.html makes Cloudflare Pages answer 404 instead of sending the home page.
      return [...paths, '/404']
        .filter((p) => !skipPatterns.has(p))
        .flatMap((path) => {
          if (path === '/projects/:slug') return projectSlugs.map((s) => `/projects/${s}`)
          if (path === '/writing/:slug') return writingSlugs.map((s) => `/writing/${s}`)
          return [path]
      })
    },
  },
} as ViteSsgConfig)
