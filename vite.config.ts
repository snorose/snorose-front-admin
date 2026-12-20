import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { execFileSync } from 'node:child_process';
import path from 'path';
import { configDefaults, defineConfig } from 'vitest/config';

function readGit(...args: string[]) {
  try {
    return execFileSync('git', args, {
      cwd: __dirname,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
  } catch {
    return '';
  }
}

const branch = process.env.CF_PAGES_BRANCH;
const releaseTagPattern = /^v\d+\.\d+\.\d+$/;
const localReleaseTag = readGit('tag', '--sort=-version:refname')
  .split('\n')
  .find((tag) => releaseTagPattern.test(tag));
const releaseTag =
  localReleaseTag ||
  (branch
    ? readGit(
        'ls-remote',
        '--tags',
        '--refs',
        '--sort=-version:refname',
        'origin'
      )
        .split('\n')
        .map((line) => line.split('\trefs/tags/')[1] ?? '')
        .find((tag) => releaseTagPattern.test(tag))
    : undefined);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __RELEASE_VERSION__: JSON.stringify(releaseTag?.slice(1) ?? '알 수 없음'),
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
