import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // Accept any host header — needed for the cloudflared tunnel.
    allowedHosts: true,
    // Point HMR at the public HTTPS endpoint so the WebSocket survives the
    // cloudflared proxy. Without this Vite tries ws://kg-demo.convex.space:5173
    // and stalls the app's first paint while it retries.
    hmr: {
      host: 'kg-demo.convex.space',
      protocol: 'wss',
      clientPort: 443,
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});
