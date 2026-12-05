import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API runs on 3001 in development; tests start it on another port (see playwright.config.js).
const API_PORT = process.env.API_PORT || 3001;

export default defineConfig({
  plugins: [react()],
  server: {
    // In development, forward /api calls to the Express server.
    proxy: { '/api': `http://localhost:${API_PORT}` },
  },
});
