import { defineConfig } from 'vite'

// Static page: index.html plus the design kit in public/assets, served as plain files.
export default defineConfig({
  base: '/',
  build: { modulePreload: { polyfill: false } },
})
