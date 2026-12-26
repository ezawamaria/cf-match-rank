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
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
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
