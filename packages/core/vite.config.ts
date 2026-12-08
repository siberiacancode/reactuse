import { oxfmt } from '@siberiacancode/oxfmt';
import { vitest } from '@siberiacancode/vitest';
import react from '@vitejs/plugin-react';
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dts from 'vite-plugin-dts';
import { defineConfig } from 'vite-plus';

import pkg from './package.json';

export default defineConfig({
  fmt: {
    ...oxfmt,
    ignorePatterns: ['**/dist', '**/node_modules', '**/cache', '**/pnpm-lock.yaml', '**/.next']
  },
  test: {
    ...vitest,
    setupFiles: './tests/setupTests.ts',
    coverage: {
      ...vitest.coverage,
      include: ['src/**/*.{ts,tsx,mts,cts}'],
      exclude: ['**/*.module.css', 'tests/**', '**/*.test.*', '**/*.demo.*', '**/*.d.ts']
    }
  },
  plugins: [
    react(),
    dts({
      afterBuild: () => {
        copyFileSync('dist/types/index.d.ts', 'dist/types/index.d.mts');
      },
      exclude: ['**/*.test.{ts,tsx}', '**/*.stories.{ts,tsx}'],
      entryRoot: 'src',
      outDirs: 'dist/types',
      tsconfigPath: './tsconfig.build.json'
    })
  ],
  resolve: {
    alias: {
      '@/tests': path.resolve(import.meta.dirname, './tests'),
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    lib: {
      entry: path.resolve(import.meta.dirname, 'src/index.ts'),
      name: pkg.name,
      fileName: (format) => `index.${format}.js`
    },
    rollupOptions: {
      input: {
        index: path.resolve(import.meta.dirname, 'src/index.ts')
      },
      external: [
        ...Object.keys(pkg.peerDependencies || {}),
        'react/jsx-runtime',
        'react-dom/client'
      ],
      output: [
        {
          format: 'es',
          dir: 'dist/esm',
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: '[name].mjs'
        },
        {
          format: 'cjs',
          dir: 'dist/cjs',
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: '[name].cjs',
          exports: 'named'
        }
      ]
    },
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true
  }
});
