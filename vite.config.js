import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  publicDir: 'static',
  build: { outDir: 'dist', sourcemap: false },
  test: {
    environment: 'jsdom', include: ['test/components/**/*.spec.jsx'],
    setupFiles: ['./test/components/setup.js'], maxWorkers: 2,
  },
});
