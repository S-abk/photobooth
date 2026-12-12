import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Use /photobooth/ on GitHub Actions / Pages builds so static assets never 404;
  // override via VITE_BASE_PATH for custom domains or root deployments.
  base: process.env.VITE_BASE_PATH || (process.env.GITHUB_ACTIONS ? '/photobooth/' : '/'),
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'zustand'],
          'vendor-three': ['three'],
          'vendor-r3f': ['@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
});
