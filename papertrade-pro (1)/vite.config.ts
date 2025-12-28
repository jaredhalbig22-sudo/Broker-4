import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Lädt Umgebungsvariablen (lokal .env oder von Vercel Server Environment)
  // Das dritte Argument '' sorgt dafür, dass alle Variablen geladen werden, nicht nur VITE_
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [react()],
    define: {
      // Ersetzt 'process.env.API_KEY' im Code durch den echten Wert beim Build
      // Dies ist notwendig, da der Browser kein 'process' Objekt hat
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    }
  };
});