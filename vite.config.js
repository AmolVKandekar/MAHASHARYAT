import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
    open: false,
    watch: { ignored: ['**/tools/build-cache/**', '**/tools/results/**', '**/android/**', '**/*.apk', '**/*.exe'] }
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0
  }
});
