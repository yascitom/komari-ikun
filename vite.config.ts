/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  test: { environment: 'node' },
  server: {
    proxy: {
      '/api': {
        target: process.env.KOMARI_ORIGIN || 'http://localhost:25774',
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
