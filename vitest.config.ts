import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@face-mark/core': path.resolve(__dirname, 'packages/core/src/index.ts'),
      '@face-mark/provider-mediapipe': path.resolve(__dirname, 'packages/provider-mediapipe/src/index.ts'),
      '@face-mark/analyzer-drowsiness': path.resolve(__dirname, 'packages/analyzer-drowsiness/src/index.ts'),
      '@face-mark/analyzer-attention': path.resolve(__dirname, 'packages/analyzer-attention/src/index.ts'),
      '@face-mark/analyzer-expression': path.resolve(__dirname, 'packages/analyzer-expression/src/index.ts'),
      '@face-mark/react': path.resolve(__dirname, 'packages/react/src/index.ts'),
    },
  },
  test: {
    include: ['packages/**/__tests__/**/*.test.ts'],
  },
});
