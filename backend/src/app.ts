import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

// Importar rutas
import userRoutes from './routes/userRoutes';
import organizationRoutes from './routes/organizationRoutes';
import categoryRoutes from './routes/categoryRoutes';
import eventRoutes from './routes/eventRoutes';
import requestRoutes from './routes/requestRoutes';
import donationRoutes from './routes/donationRoutes';
import auditRoutes from './routes/auditRoutes';
import postulacionRoutes from './routes/postulacionRoutes';
import verificationRoutes from './routes/verificationRoutes';

// Importar middleware de error y diagnóstico DB
import { errorHandler } from './middlewares/errorMiddleware';
import { db } from './config/db';

const app = express();

// Middlewares de seguridad y utilidades
app.use(helmet({
  contentSecurityPolicy: false, // Desactivar para desarrollo con iframe de AI Studio
}));
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));

// Montar rutas de la API REST
app.use('/api/users', userRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/audits', auditRoutes);
app.use('/api/postulaciones', postulacionRoutes);
app.use('/api/verifications', verificationRoutes);

// Ruta de estado de la API
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Give&Go Backend API está operando correctamente.',
    data: {
      uptime: process.uptime(),
      time: new Date(),
      database: db.getConnectionDiagnostics()
    }
  });
});

// Ruta para descarga del APK oficial de Android
app.get('/api/download/apk', (req, res) => {
  const externalApkUrl = process.env.APK_DOWNLOAD_URL?.trim();
  if (externalApkUrl && /^https?:\/\//i.test(externalApkUrl)) {
    return res.redirect(302, externalApkUrl);
  }

  const fs = require('fs');
  const path = require('path');
  const candidates = [
    path.join(process.cwd(), 'frontend_web', 'public', 'GiveAndGo.apk'),
    path.join(process.cwd(), 'public', 'GiveAndGo.apk'),
  ];

  const validApk = candidates.find((p) => {
    try {
      return fs.existsSync(p) && fs.statSync(p).size > 10240;
    } catch {
      return false;
    }
  });

  if (validApk) {
    return res.download(validApk, 'GiveAndGo.apk');
  }

  return res.status(404).json({
    success: false,
    code: 'APK_NOT_PUBLISHED',
    message:
      'El paquete APK oficial aún no ha sido compilado o enlazado. Genera el APK con "npm run build:apk" en frontend_mobile y configura APK_DOWNLOAD_URL o súbelo a frontend_web/public/GiveAndGo.apk.',
  });
});

// Manejador centralizado de errores
app.use(errorHandler);

export default app;
