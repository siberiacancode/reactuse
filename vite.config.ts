import { oxfmt } from '@siberiacancode/oxfmt';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  check: {
    fmt: false,
    lint: false
  },
  fmt: {
    ...oxfmt,
    ignorePatterns: ['**/dist', '**/node_modules', '**/cache', '**/pnpm-lock.yaml', '**/.next']
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true
    }
  }
});
