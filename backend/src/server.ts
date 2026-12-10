import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// Cargar variables de entorno locales de backend/.env y de raíz si existen
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import app from './app';
import { initDB } from './config/db';

const portArgIndex = process.argv.indexOf('--port');
const cliPort = portArgIndex !== -1 && process.argv[portArgIndex + 1] ? parseInt(process.argv[portArgIndex + 1], 10) : NaN;
const PORT = !isNaN(cliPort) && cliPort > 0 ? cliPort : parseInt(process.env.PORT || '3000', 10);

const hostArgIndex = process.argv.indexOf('--host');
const HOST = hostArgIndex !== -1 && process.argv[hostArgIndex + 1] ? process.argv[hostArgIndex + 1] : '0.0.0.0';

const COMPRESSIBLE_MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

const compressedAssetCache = new Map<string, Buffer>();

function sendCompressedFile(req: any, res: any, filePath: string, isHtmlFallback = false): boolean {
  const ext = path.extname(filePath).toLowerCase();
  const mime = COMPRESSIBLE_MIME_TYPES[ext];
  if (!mime) return false;

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const encoding = acceptEncoding.includes('br')
    ? 'br'
    : acceptEncoding.includes('gzip')
      ? 'gzip'
      : '';

  if (!encoding) return false;

  const cacheKey = `${filePath}:${encoding}`;
  let compressed = compressedAssetCache.get(cacheKey);
  if (!compressed) {
    const raw = fs.readFileSync(filePath);
    compressed = encoding === 'br'
      ? zlib.brotliCompressSync(raw, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 }
        })
      : zlib.gzipSync(raw);
    compressedAssetCache.set(cacheKey, compressed);
  }

  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Encoding', encoding);
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader(
    'Cache-Control',
    isHtmlFallback || ext === '.html'
      ? 'no-cache'
      : 'public, max-age=31536000, immutable'
  );
  res.setHeader('Content-Length', compressed.length);

  if (req.method === 'HEAD') {
    res.status(200).end();
  } else {
    res.status(200).send(compressed);
  }
  return true;
}

async function startServer() {
  // 1. Inicializar Base de Datos (con auto-fallback si no se detecta MySQL activo)
  await initDB();

  // 2. Configurar Vite para Servir el Frontend de React en Desarrollo
  if (process.env.NODE_ENV !== 'production') {
    console.log('⚡ Iniciando servidor de desarrollo de Vite...');
    const { createServer: createViteServer } = await import('vite');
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
    // Servir archivos estáticos construidos en producción (Vite compila en frontend_web/dist por defecto)
    const frontendDistPath = path.join(process.cwd(), 'frontend_web', 'dist');
    const rootDistPath = path.join(process.cwd(), 'dist');
    const distPath = fs.existsSync(path.join(frontendDistPath, 'index.html'))
      ? frontendDistPath
      : rootDistPath;
    const resolvedDistRoot = path.resolve(distPath);

    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api')) {
        return next();
      }
      const cleanRelPath = req.path === '/' ? 'index.html' : req.path.replace(/^\/+/, '');
      const candidatePath = path.resolve(resolvedDistRoot, cleanRelPath);
      if (
        (candidatePath === resolvedDistRoot || candidatePath.startsWith(resolvedDistRoot + path.sep)) &&
        fs.existsSync(candidatePath) &&
        fs.statSync(candidatePath).isFile()
      ) {
        if (sendCompressedFile(req, res, candidatePath)) {
          return;
        }
      }
      return next();
    });

    app.use(expressStatic(distPath, { maxAge: '1y', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      const indexFile = path.join(resolvedDistRoot, 'index.html');
      if (sendCompressedFile(req, res, indexFile, true)) {
        return;
      }
      return res.sendFile(indexFile);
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
function expressStatic(p: string, options?: Record<string, any>) {
  const express = require('express');
  return express.static(p, options);
}

startServer().catch(err => {
  console.error('❌ Error fatal al iniciar el servidor:', err);
});
