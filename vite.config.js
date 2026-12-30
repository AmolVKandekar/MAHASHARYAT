import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'strip-development-controls',
    apply: 'build',
    transformIndexHtml: html => html.replace(/<label class="unlock-toggle">[\s\S]*?<\/label>/g, ''),
  }],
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
