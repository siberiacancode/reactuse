import { oxfmt } from '@siberiacancode/oxfmt';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {
    ...oxfmt,
    ignorePatterns: ['**/dist', '**/node_modules', '**/cache', '**/pnpm-lock.yaml', '**/.next']
  },
  pack: {
    clean: true,
    dts: { generator: 'tsrs' },
    entry: ['src/bin.ts'],
    format: ['esm'],
    sourcemap: true,
    minify: true,
    target: 'esnext',
    outDir: 'dist'
  }
});
