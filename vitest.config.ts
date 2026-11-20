import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: '.',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['./src/test/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['./node_modules/**', './dist/**'],
    globals: true,
    clearMocks: true,
  },
});
