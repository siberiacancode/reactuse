import { oxfmt } from '@siberiacancode/oxfmt';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {
    ...oxfmt,
    ignorePatterns: ['**/dist', '**/node_modules', '**/cache', '**/pnpm-lock.yaml', '**/.next']
  }
});
