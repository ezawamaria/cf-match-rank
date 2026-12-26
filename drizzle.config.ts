import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './shared/database/schema.ts',
  out: './drizzle',
  driver: 'd1-http',
  dialect: 'sqlite',
})
