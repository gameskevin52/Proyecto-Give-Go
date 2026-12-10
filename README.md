# Give&Go — Plataforma Comunitaria de Voluntariado y Donaciones

**Give&Go** es un ecosistema integral diseñado para conectar a voluntarios comprometidos, donantes solidarios, organizaciones no gubernamentales (ONGs) y beneficiarios en situación de vulnerabilidad, optimizando la gestión social mediante tecnología accesible, segura y transparente.

---

## 📁 Estructura del Repositorio

El proyecto está organizado en una arquitectura modular limpia y desacoplada compuesta por cuatro submódulos principales:

```text
giveandgo/
├── database/            # Infraestructura MySQL/TiDB, esquema consolidado (giveandgo_full_xampp.sql) y seeds
├── scripts/             # Utilidad ETL de migración hacia la nube (migrate_cloud_db.ts / npm run db:migrate)
├── backend/             # API REST en Node.js / Express / TypeScript (JWT, bcryptjs, SMTP OTP)
├── netlify/functions/   # Adaptador serverless-http (api.ts) para ejecución de la API en Netlify Functions
├── frontend_web/        # Aplicación web SPA en React 18, Vite, Tailwind CSS y Leaflet
├── frontend_mobile/     # App móvil React Native (Expo SDK 52 + EAS APK) conectada a producción
├── documentacion_entrega/ # Paquete oficial SENA / IEEE / ISO 25010 actualizado a producción
├── netlify.toml         # Reglas de CDN, esbuild Functions y enrutamiento /api/*
├── .gitignore           # Exclusiones globales de Git
└── README.md            # Documentación general del ecosistema Give&Go
```

---

## 🎯 Propósito de Cada Módulo

### 1. `database/`
* **Propósito**: Gestión completa del almacenamiento relacional en MySQL.
* **Componentes**:
  * `schema/`: Esquema consolidado (`giveandgo_schema.sql`) y esquemas individuales por entidad (usuarios, organizaciones, convocatorias, donaciones, beneficiarios, auditoría).
  * `migrations/`: Scripts de evolución de esquema versionados.
  * `seeds/`: Datos iniciales de prueba y catálogo (`initial_seeds.sql`).
* **Documentación detallada**: Ver [`database/README.md`](./database/README.md).

### 2. `backend/`
* **Propósito**: Servidor API RESTful para la lógica de negocio, seguridad, autenticación (`JWT`/`bcryptjs`), recuperación OTP (`password_resets` + Gmail SMTP `:465`) y persistencia.
* **Tecnologías**: Node.js, Express, TypeScript, MySQL2, Helmet, CORS, Express-Validator, `serverless-http`.
* **Características**:
  * Control de acceso basado en roles (RBAC): Administrador, Organización, Voluntario, Beneficiario.
  * Modo Cloud & Local: Conexión TLS (`DB_SSL=true`, puerto `4000`) hacia **TiDB Cloud Serverless** en producción sobre Netlify Functions, y compatibilidad local con XAMPP (`:3306`) o `fallback_db.json` en desarrollo.
* **Documentación detallada**: Ver [`backend/README.md`](./backend/README.md).

### 3. `frontend_web/`
* **Propósito**: Portal web interactivo y responsivo para computadoras y dispositivos móviles.
* **Tecnologías**: React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide Icons, Leaflet Maps.
* **Vistas principales**:
  * Panel de Administración y verificación de ONGs.
  * Portal de Voluntariado con catálogo de eventos y mapa interactivo de convocatorias.
  * Módulo de Donaciones (monetarias y en especie con cálculo en pesos COP).
  * Solicitudes de asistencia para beneficiarios.
* **Documentación detallada**: Ver [`frontend_web/README.md`](./frontend_web/README.md).

### 4. `frontend_mobile/`
* **Propósito**: Aplicación móvil nativa para voluntarios y beneficiarios en campo.
* **Tecnologías**: React Native, Expo, React Navigation, TypeScript, Lucide Icons Native.
* **Arquitectura**: Modular orientada a características (*Feature-based architecture*):
  * `features/auth`: Registro e inicio de sesión seguro.
  * `features/events`: Exploración, filtros y postulación a voluntariados.
  * `features/donations`: Registro de aportes y seguimiento.
  * `features/beneficiary`: Solicitudes directas de ayuda y recursos.
  * `features/profile`: Perfil de usuario, historial y configuración.
  * `features/notifications`: Alertas de eventos y cambios de estado.
* **Documentación detallada**: Ver [`frontend_mobile/README.md`](./frontend_mobile/README.md).

---

## 🌐 Entorno en Producción (Desplegado)

* **Portal Web Oficial**: [`https://giveandgoco.netlify.app`](https://giveandgoco.netlify.app) (Netlify Edge CDN)
* **API REST Serverless**: [`https://giveandgoco.netlify.app/api`](https://giveandgoco.netlify.app/api) (Netlify Functions vía `netlify/functions/api.ts`)
* **Salud y Diagnóstico BD**: [`https://giveandgoco.netlify.app/api/health`](https://giveandgoco.netlify.app/api/health)
* **Base de Datos Cloud**: **TiDB Cloud Serverless** (`giveandgo_v2`, puerto `4000`, `DB_SSL=true`)
* **Correo Oficial de Soporte / OTP**: `soportegiveandgo@gmail.com`

---

## 🚀 Guía de Despliegue Cloud y Desarrollo Local

### Prerrequisitos
* Node.js v20 LTS (o v18+) y npm v9+
* Cuenta de TiDB Cloud Serverless (producción) o XAMPP MySQL (desarrollo local)

---

### Opción A: Migración y Despliegue en Producción (Netlify + TiDB Cloud)

```bash
# 1. Instalar dependencias y migrar base de datos hacia TiDB Cloud Serverless (:4000 TLS)
npm install
npm run db:migrate

# 2. Validar tipos, pruebas y compilar bundle Web (frontend_web/dist)
npm run lint && npm test && npm run build:netlify

# 3. Importar .env y desplegar CDN + Functions en Netlify
npx netlify-cli env:import .env
npx netlify-cli deploy --prod --dir=frontend_web/dist --functions=netlify/functions
```

### Opción B: Ejecución Unificada en Desarrollo Local (`localhost:3000`)

```bash
# Iniciar servidor Express + Vite middlewares simultáneamente en entorno local
npm run dev
```

* **Frontend Web Local**: `http://localhost:3000`
* **Backend API Local**: `http://localhost:3000/api`
* **Salud Local**: `http://localhost:3000/api/health`

---

### Opción B: Ejecución Módulo por Módulo

Cada módulo puede ejecutarse de forma 100% independiente:

#### 1. Levantar la Base de Datos (`database/`)
```bash
# Importar el esquema consolidado en MySQL
mysql -u root -p < database/schema/giveandgo_schema.sql

# Poblar datos iniciales de prueba
mysql -u root -p < database/seeds/initial_seeds.sql
```

#### 2. Levantar el Backend (`backend/`)
```bash
cd backend
npm install
npm run dev
# El backend estará disponible en http://localhost:3000/api
```

#### 3. Levantar el Frontend Web (`frontend_web/`)
```bash
cd frontend_web
npm install
npm run dev
# El frontend web se abrirá en http://localhost:5173
```

#### 4. Levantar o Compilar la Aplicación Móvil (`frontend_mobile/`)
```bash
cd frontend_mobile
npm install
# Pruebas con Expo Go (apunta a https://giveandgoco.netlify.app/api por defecto)
npx expo start
# Generar APK Android en Expo EAS (owner: gameskevin52)
npm run build:apk
```

---

## 🔐 Usuarios y Credenciales de Prueba

| Rol | Correo Electrónico | Contraseña |
| :--- | :--- | :--- |
| **Administrador** | `admin@giveandgo.com` | `Admin123*` |
| **Voluntario** | `carlos@volunteer.com` | `User123*` |
| **Beneficiario** | `juan@beneficiary.com` | `User123*` |
| **Organización** | `contacto@manosporkennedy.org` | `User123*` |

---

## 📄 Licencia

Este proyecto está bajo la Licencia Apache 2.0. Consulta los archivos correspondientes para más información.
