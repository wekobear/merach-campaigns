import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./node_modules/merach-design-system/src', import.meta.url)) },
    dedupe: ['react','react-dom']
  },
  plugins: [tailwind()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    target: 'es2022',
    outDir: '../assets/board',
    emptyOutDir: false,
    lib: {
      entry: 'index.tsx', name: 'MerachBoard', formats: ['iife'],
      fileName: () => 'board.js'
    },
    minify: true, cssMinify: true
  }
});
