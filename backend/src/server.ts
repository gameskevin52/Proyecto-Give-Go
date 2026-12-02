import dotenv from 'dotenv';
import path from 'path';
<<<<<<< HEAD:frontend_web/backend/src/server.ts
import express from 'express';
=======

// Cargar variables de entorno locales de backend/.env y de raíz si existen
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../.env') });

>>>>>>> main:backend/src/server.ts
import app from './app';
import { initDB } from './config/db';
import { createServer as createViteServer } from 'vite';

const portArgIndex = process.argv.indexOf('--port');
const cliPort = portArgIndex !== -1 && process.argv[portArgIndex + 1] ? parseInt(process.argv[portArgIndex + 1], 10) : NaN;
const PORT = !isNaN(cliPort) && cliPort > 0 ? cliPort : parseInt(process.env.PORT || '3000', 10);

const hostArgIndex = process.argv.indexOf('--host');
const HOST = hostArgIndex !== -1 && process.argv[hostArgIndex + 1] ? process.argv[hostArgIndex + 1] : '0.0.0.0';

async function startServer() {

<<<<<<< HEAD:frontend_web/backend/src/server.ts
    // 1. Inicializar Base de Datos
    await initDB();

    // 2. Configurar Vite para servir el Frontend en desarrollo
    if (process.env.NODE_ENV !== 'production') {

        console.log('🚀 Iniciando servidor de desarrollo de Vite...');

        const vite = await createViteServer({
            server: {
                middlewareMode: true
            },
            appType: 'spa',
        });

        app.use(vite.middlewares);

    } else {

        // 3. Servir archivos estáticos en producción
        const distPath = path.join(process.cwd(), 'dist');

        app.use(express.static(distPath));

        app.get('*', (req, res) => {
            res.sendFile(path.join(distPath, 'index.html'));
        });
    }

    // 4. Iniciar servidor
    app.listen(PORT, '0.0.0.0', () => {

        console.log('🚀 Servidor Give&Go iniciado correctamente.');
        console.log(`👉 Backend API: http://localhost:${PORT}/api`);
        console.log(`👉 Frontend App: http://localhost:${PORT}`);

    });
=======
  // 2. Configurar Vite para Servir el Frontend de React en Desarrollo
  if (process.env.NODE_ENV !== 'production') {
    console.log('⚡ Iniciando servidor de desarrollo de Vite...');
    const frontendDir = path.resolve(process.cwd(), 'frontend_web');
    const vite = await createViteServer({
      root: frontendDir,
      configFile: path.resolve(frontendDir, 'vite.config.ts'),
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Montar el middleware de Vite para que procese las peticiones estáticas del frontend
    app.use(vite.middlewares);
  } else {
    // Servir archivos estáticos construidos en el directorio /dist en producción
    const distPath = path.join(process.cwd(), 'dist');
    app.use(expressStatic(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // 3. Escuchar en el host y puerto configurados (0.0.0.0 para compatibilidad de red y contenedores)
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Servidor Give&Go iniciado correctamente.`);
    console.log(`👉 Backend API: http://localhost:${PORT}/api`);
    console.log(`👉 Frontend App: http://localhost:${PORT}`);
  });
}

// Helper para evitar problemas de tipos con static e imports dinámicos en ESM/CJS de esbuild
function expressStatic(p: string) {
  const express = require('express');
  return express.static(p);
>>>>>>> main:backend/src/server.ts
}

startServer().catch(err => {

    console.error('❌ Error fatal al iniciar el servidor:', err);

});