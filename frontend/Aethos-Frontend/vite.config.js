import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const management = env.VITE_MANAGEMENT_BACKEND_ORIGIN || env.VITE_BACKEND_ORIGIN || 'http://localhost:8082';
  const gateway = env.VITE_GATEWAY_BACKEND_ORIGIN || 'http://localhost:8081';
  const analytics = env.VITE_ANALYTICS_BACKEND_ORIGIN || 'http://localhost:8083';

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      proxy: {
        // Match analytics before generic /api so it reaches the Analytics service.
        '/api/analytics': { target: analytics, changeOrigin: true },
        '/api': { target: management, changeOrigin: true },
        '/gateway': {
          target: gateway,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/gateway/, '') || '/',
        },
        '/health/management': {
          target: management,
          changeOrigin: true,
          rewrite: () => '/health',
        },
        '/health/gateway': {
          target: gateway,
          changeOrigin: true,
          rewrite: () => '/health',
        },
        '/health/analytics': {
          target: analytics,
          changeOrigin: true,
          rewrite: () => '/health',
        },
        // Existing Topbar management-health check remains compatible.
        '/health': { target: management, changeOrigin: true },
      },
    },
  };
});
