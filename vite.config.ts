import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { configDefaults, defineConfig } from 'vitest/config';

const commitSha = process.env.CF_PAGES_COMMIT_SHA;
const productionCommit =
  process.env.CF_PAGES_BRANCH === 'main' &&
  commitSha &&
  /^[a-f0-9]{40}$/.test(commitSha)
    ? commitSha
    : null;

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __PRODUCTION_COMMIT_SHA__: JSON.stringify(productionCommit),
  },
  test: {
    exclude: [...configDefaults.exclude, 'e2e/**'],
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
