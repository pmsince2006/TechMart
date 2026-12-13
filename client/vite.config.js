import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// When executing inside a Windows directory junction, align process.cwd() with the real canonical path
// so Rollup/Vite accurately generates root-relative asset and HTML paths.
const clientDir = fs.realpathSync(path.dirname(fileURLToPath(import.meta.url)));
if (process.cwd() !== clientDir) {
  try {
    process.chdir(clientDir);
  } catch {}
}

const BACKEND_PORT = process.env.BACKEND_PORT || 3000;
const BACKEND_TARGET = `http://localhost:${BACKEND_PORT}`;

export default defineConfig({
  plugins: [react()],
  root: clientDir,
  server: {
    port: 5173,
    // Reverse proxy to route API and static uploads to the Express backend
    proxy: {
      '/api': {
        target: BACKEND_TARGET,
        changeOrigin: true,
        secure: false
      },
      '/uploads': {
        target: BACKEND_TARGET,
        changeOrigin: true,
        secure: false
      }
    }
  }
});
