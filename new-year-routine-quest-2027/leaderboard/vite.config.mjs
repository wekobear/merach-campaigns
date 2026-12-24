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
    outDir: '../assets/ranking',
    emptyOutDir: false,
    lib: {
      entry: 'index.tsx', name: 'MerachGallery', formats: ['iife'],
      fileName: () => 'gallery.js'
    },
    minify: true, cssMinify: true
  }
});
