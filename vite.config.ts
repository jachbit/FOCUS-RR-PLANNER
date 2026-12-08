import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Static app, no server: built into docs/ so GitHub Pages can serve it from the repo's /docs folder.
// base './' keeps every asset path relative, so it works on localhost:8142 and under /FOCUS-RR-PLANNER/.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'docs', emptyOutDir: true },
  server: { port: 8142, strictPort: true },
  preview: { port: 8142, strictPort: true },
})
