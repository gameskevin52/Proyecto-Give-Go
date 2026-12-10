# Give&Go — Backend API (Node.js / Express / TypeScript)

Módulo encargado de la API REST, autenticación (`JWT` + `bcryptjs`), recuperación OTP (`password_resets` + Gmail SMTP `soportegiveandgo@gmail.com`), lógica de negocio y persistencia en **TiDB Cloud Serverless** (`:4000` TLS) sobre **Netlify Functions** (`netlify/functions/api.ts`), conservando compatibilidad local con puerto `3000`, XAMPP y `fallback_db.json`.

## Arquitectura del Backend

```text
backend/
├── src/
│   ├── config/          # Conexión TiDB Cloud (:4000 TLS) / MySQL XAMPP / Fallback + tabla password_resets
│   ├── controllers/     # Controladores HTTP de endpoints (incl. verificación y reseteo OTP)
│   ├── middlewares/     # Auth JWT, validación RBAC, manejador de errores
│   ├── models/          # Modelos de datos y queries SQL parametrizadas (mysql2)
│   ├── routes/          # Definición de 9 módulos REST (/api/*)
│   ├── services/        # Lógica de negocio y envío SMTP (emailService.ts)
│   ├── utils/           # Hashing bcryptjs (compatible Lambda), tokens JWT y logger de auditoría
│   ├── validators/      # Reglas express-validator para payloads
│   ├── app.ts           # Inicialización Express (expuesta vía netlify/functions/api.ts en producción)
│   └── server.ts        # Punto de arranque local en puerto 3000 con Vite middleware
├── .env.example         # Plantilla de variables de entorno
└── package.json         # Workspaces y scripts del backend
```

## Endpoints Principales

- `POST /api/users/login` / `register` / `forgot-password` / `verify-code` / `reset-password`
- `GET /api/events` — Catálogo público y georreferenciado con segmentación `publico_objetivo`
- `POST /api/donations` — Procesamiento de donaciones monetarias y en especie
- `GET /api/organizations` & `/api/verifications` — Directorio y validación documental de ONGs
- `GET /api/download/apk` — Redirección o descarga del paquete Android APK cuando está configurado
- `GET /api/health` — Diagnóstico de salud de la API y estado de conexión TiDB/MySQL (`mysqlConnected`)
