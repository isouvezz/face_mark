import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@face-mark/core': path.resolve(__dirname, '../../packages/core/src'),
      '@face-mark/react': path.resolve(__dirname, '../../packages/react/src'),
      '@face-mark/provider-mediapipe': path.resolve(__dirname, '../../packages/provider-mediapipe/src'),
      '@face-mark/analyzer-drowsiness': path.resolve(__dirname, '../../packages/analyzer-drowsiness/src'),
      '@face-mark/analyzer-attention': path.resolve(__dirname, '../../packages/analyzer-attention/src'),
      '@face-mark/analyzer-expression': path.resolve(__dirname, '../../packages/analyzer-expression/src'),
      '@face-mark/analyzer-voice': path.resolve(__dirname, '../../packages/analyzer-voice/src'),
      '@face-mark/interview-coach': path.resolve(__dirname, '../../packages/interview-coach/src'),
    },
  },
  server: {
    port: 3001,
    open: true,
  },
});
