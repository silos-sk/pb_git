import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import unsplashFunction from './netlify/functions/unsplash.js';

// Serves the Netlify Function at /api/unsplash for `npm run dev` and `npm run preview`,
// so the app behaves the same locally as on Netlify.
function localFunctions() {
  const middleware = async (req, res) => {
    try {
      const request = new Request(`http://localhost${req.originalUrl}`, { method: req.method });
      const response = await unsplashFunction(request);
      res.statusCode = response.status;
      response.headers.forEach((value, name) => res.setHeader(name, value));
      res.end(await response.text());
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Local function error.' }));
    }
  };
  return {
    name: 'local-netlify-functions',
    // Block bodies on purpose: a returned function would be run by Vite as a post-hook.
    configureServer(server) {
      server.middlewares.use('/api/unsplash', middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/unsplash', middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  // Make UNSPLASH_ACCESS_KEY from .env visible to the function (Vite only exposes
  // VITE_-prefixed variables to the browser, so the key never reaches the bundle).
  const env = loadEnv(mode, process.cwd(), '');
  if (env.UNSPLASH_ACCESS_KEY && !process.env.UNSPLASH_ACCESS_KEY) {
    process.env.UNSPLASH_ACCESS_KEY = env.UNSPLASH_ACCESS_KEY;
  }

  return {
    plugins: [react(), localFunctions()],
    server: {
      host: true,           // reachable from outside the Docker container
      port: 3000,
      watch: { usePolling: true }, // file change detection on Docker bind mounts
    },
    preview: { host: true, port: 3000 },
    build: {
      outDir: 'build',      // same folder CRA used, so the Netlify publish dir is unchanged
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
    },
  };
});
