import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { content } from './src/content'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Chèn meta title/description/Open Graph từ src/content.ts vào index.html */
function contentMeta(): Plugin {
  return {
    name: 'christmas-chain-meta',
    transformIndexHtml(html) {
      const site = content.meta.siteUrl.replace(/\/$/, '')
      const og = /^https?:/.test(content.meta.ogImage) ? content.meta.ogImage : `${site}${content.meta.ogImage}`
      return html
        .replace(/%TITLE%/g, esc(content.meta.title))
        .replace(/%DESCRIPTION%/g, esc(content.meta.description))
        .replace(/%OG_IMAGE%/g, esc(og))
        .replace(/%SITE_URL%/g, esc(site || '/'))
    },
  }
}

export default defineConfig({
  plugins: [react(), contentMeta()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
        },
      },
    },
  },
})
