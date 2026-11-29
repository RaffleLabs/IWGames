import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The game art is plain static files; the playground serves the package's own copy.
  publicDir: resolve(__dirname, '../../packages/iw-games/public'),
  // The playground runs the library from source, so a change in a game shows up straight away.
  resolve: { alias: { '@rafflelabs/iw-games': resolve(__dirname, '../../packages/iw-games/src/index.ts') } },
  // Relative addresses, so the built pages work from any folder (and from a plain file host).
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: { index: resolve(__dirname, 'index.html'), try: resolve(__dirname, 'try.html') },
    },
  },
  server: { port: 5173 },
});
