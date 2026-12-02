import tailwindcss from 'tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
<<<<<<< HEAD
    server: {
      hmr: false, // Desactiva HMR completamente
      watch: null,
    }
  };
});
=======
  },
  server: {
    port: 3000,
    hmr: false,
    ws: false,
    watch: null,
  },
  optimizeDeps: {
    include: ['react-is', 'recharts'],
  },
});
>>>>>>> main
