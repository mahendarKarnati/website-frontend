import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const envDir = fileURLToPath(new URL('../env/', import.meta.url));

export default defineConfig(({ mode }) => {
  const { BACKEND_PROXY_TARGET = 'http://localhost:8080' } = loadEnv(mode, envDir, 'BACKEND_PROXY_');
  const backend = { target: BACKEND_PROXY_TARGET };
  return {
    envDir,
    plugins: [react()],
    define: { global: 'globalThis' },
    server: {
      proxy: {
        '/api': backend,
        '/uploads': backend,
        '/ws': { ...backend, ws: true },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
    },
  };
});
