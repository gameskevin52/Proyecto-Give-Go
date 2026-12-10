# Give&Go — Frontend Web (React + Vite + Tailwind CSS)

Aplicación web oficial de **Give&Go**, desplegada en **Netlify Edge CDN** ([`https://giveandgoco.netlify.app`](https://giveandgoco.netlify.app)) y conectada mediante `/api/*` a Netlify Functions y TiDB Cloud Serverless.

## Arquitectura de Carpetas

```text
frontend_web/
├── src/
│   ├── assets/              # Recursos estáticos
│   ├── components/          # BrandLogo.tsx, ApkDownloadModal.tsx, EventLocationMap.tsx, modals
│   ├── contexts/            # Contexto global de autenticación (AuthContext)
│   ├── hooks/               # Custom hooks
│   ├── layouts/             # DashboardLayout y PublicLayout (correo oficial soportegiveandgo@gmail.com)
│   ├── pages/               # Home, Login, Register, ForgotPassword, Events, Map, Donations, Dashboards
│   ├── routes/              # Enrutador React Router v6 con ProtectedRoute por rol
│   ├── services/            # Cliente HTTP apiFetch (/api/*) con inyección automática de JWT
│   ├── types/               # Tipado estricto TypeScript y vite-env.d.ts
│   └── main.tsx             # Punto de montaje en el DOM
├── public/                  # favicon.ico, favicon.svg, apple-touch-icon.png, icon-512.png
├── index.html               # Meta tags, OpenGraph y enlaces de favicon oficiales
├── package.json             # Dependencias del frontend web
└── README.md                # Documentación técnica
```
