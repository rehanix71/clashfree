import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// parseTimetable.js imports the pdf.js worker directly, which would run it on
// the main thread and freeze the page. For the website, skip that import:
// loadFile.js gives pdf.js the address of the real worker file instead.
const WORKER = 'pdfjs-dist/legacy/build/pdf.worker.mjs'
const EMPTY = '\0no-inline-pdf-worker'
const pdfWorkerAsFile = {
  name: 'pdf-worker-as-file',
  enforce: 'pre',
  resolveId: (id) => (id === WORKER ? EMPTY : null),
  load: (id) => (id === EMPTY ? 'export {}' : null),
}

export default defineConfig({
  plugins: [react(), ...(process.env.VITEST ? [] : [pdfWorkerAsFile])],
  test: {
    exclude: [...configDefaults.exclude, '_backup/**'],
    // Some tests read the whole PDF, which is slow on a busy computer.
    testTimeout: 30000,
    hookTimeout: 30000,
  },
})
