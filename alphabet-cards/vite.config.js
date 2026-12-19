import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Keep the REACT_APP_ prefix so existing .env files and the Netlify
  // environment variable keep working after leaving Create React App.
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: {
    host: true,           // reachable from outside the Docker container
    port: 3000,
    watch: { usePolling: true }, // file change detection on Docker bind mounts
  },
  preview: { host: true, port: 3000 },
  build: {
    outDir: 'build',      // same folder CRA used, so the Netlify publish dir is unchanged
  },
});
