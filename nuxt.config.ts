import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-26',
  devtools: { enabled: false },

  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },

  nitro: {
    // Workers 默认预设；部署 Pages 时使用 `nuxt build --preset cloudflare_pages` 覆盖
    preset: 'cloudflare_module',
    cloudflare: {
      nodeCompat: true,
    },
  },

  hooks: {
    'nitro:config': (nitroConfig) => {
      // 只为 Workers 预设生成 Wrangler 部署配置；Pages 预设保持关闭，
      // 避免把缺 database_id 的 DB 声明写入 dist/_worker.js/wrangler.json，
      // 覆盖 Cloudflare 后台手动配置的 D1 绑定。
      nitroConfig.cloudflare ??= {}
      nitroConfig.cloudflare.deployConfig = nitroConfig.preset !== 'cloudflare_pages'
    },
  },

  runtimeConfig: {
    adminPassword: process.env.ADMIN_PASSWORD,
    public: {
      siteTitle: '🎾 TennisRank Edge',
    },
  },

  components: [
    { path: '~/features/ranking/components', prefix: 'Ranking' },
    '~/components',
  ],
  imports: {
    dirs: [
      'features/*/composables',
      'features/*/utils',
    ],
  },
})
