import { defineConfig } from 'rollup';
import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import dts from 'rollup-plugin-dts';

export default defineConfig([
  {
    input: 'src/index.ts',
    output: [
      { file: 'dist/index.mjs', format: 'esm', sourcemap: true },
      { file: 'dist/index.cjs', format: 'cjs', sourcemap: true },
    ],
    external: ['@face-mark/core', '@mediapipe/tasks-vision'],
    plugins: [
      resolve(),
      commonjs(),
      typescript({ tsconfig: './tsconfig.json' }),
    ],
  },
  // Worker entry — built as a standalone ESM bundle so that
  // `new URL('./worker.mjs', import.meta.url)` resolves at runtime.
  {
    input: 'src/worker.ts',
    output: {
      file: 'dist/worker.mjs',
      format: 'esm',
      sourcemap: true,
    },
    external: ['@mediapipe/tasks-vision'],
    plugins: [
      resolve(),
      commonjs(),
      typescript({ tsconfig: './tsconfig.json' }),
    ],
  },
  {
    input: 'src/index.ts',
    output: { file: 'dist/index.d.ts', format: 'esm' },
    external: ['@face-mark/core', '@mediapipe/tasks-vision'],
    plugins: [dts()],
  },
]);
