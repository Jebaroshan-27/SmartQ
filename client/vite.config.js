import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  // Load frontend environment variables strictly from client/
  const clientEnv = loadEnv(mode, __dirname, '');
  const devProxyTarget = clientEnv.VITE_DEV_PROXY_TARGET || 'http://localhost:5000';

  return {
    root: __dirname,
    envDir: __dirname,
    base: '/',
    plugins: [react()],
    server: {
      port: 3000,
      open: true,
      proxy: {
        '/api': {
          target: devProxyTarget,
          changeOrigin: true,
          secure: false,
        },
        '/socket.io': {
          target: devProxyTarget,
          ws: true,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: path.resolve(__dirname, 'dist'),
      emptyOutDir: true,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-ui': ['lucide-react', 'clsx', 'tailwind-merge'],
            'vendor-net': ['axios', 'socket.io-client'],
          },
        },
      },
    },
  };
});
