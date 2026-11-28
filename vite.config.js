import { defineConfig } from 'vite';

// The app also runs with no build step at all (see README). When Vite is used,
// bare "three" imports resolve from node_modules instead of the CDN import map.
export default defineConfig({
  base: './',
  server: { port: 5173, open: true },
  build: { outDir: 'dist', target: 'es2022' }
});
