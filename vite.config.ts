import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';

export default defineConfig({
  root: path.resolve(import.meta.dirname, 'client'),
  plugins: [vue()],
  build: { outDir: path.resolve(import.meta.dirname, 'dist'), emptyOutDir: true },
});
