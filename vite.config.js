import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { HOME_TITLE, PAGES } from './src/pageMeta.js'

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

// Writes <page>/index.html for every page, with its own title and preview text.
const pageFiles = () => ({
  name: 'page-files',
  apply: 'build',
  writeBundle({ dir }) {
    const home = readFileSync(join(dir, 'index.html'), 'utf8')
    for (const [path, { title, description }] of Object.entries(PAGES)) {
      const html = home
        .replaceAll(HOME_TITLE, escapeHtml(title))
        .replace(/(<meta (?:name|property)="(?:og:)?description" content=")[^"]*/g, `$1${escapeHtml(description)}`)
      if (!html.includes(`<title>${escapeHtml(title)}</title>`)) {
        throw new Error(`HOME_TITLE in src/pageMeta.js must match the title in index.html`)
      }
      mkdirSync(join(dir, path), { recursive: true })
      writeFileSync(join(dir, path, 'index.html'), html)
    }
  },
})

// https://vitejs.dev/config/
export default defineConfig({
  base:"/portfolio/",
  plugins: [react(), pageFiles()],
})
