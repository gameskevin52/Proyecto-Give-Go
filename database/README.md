# Give&Go — Base de Datos (MySQL)

Este módulo contiene toda la infraestructura de datos del ecosistema **Give&Go**.

## Estructura del Directorio

```text
database/
├── migrations/
│   ├── 001_initial_schema.sql
│   └── 002_add_verification_to_organizations.sql
├── seeds/
│   ├── 01_categories.sql
│   ├── 02_users.sql
│   ├── 03_organizations.sql
│   ├── 04_events.sql
│   ├── 05_requests.sql
│   ├── 06_donations.sql
│   ├── 07_audits.sql
│   └── initial_seeds.sql
├── schema/
│   ├── users.sql
│   ├── organizations.sql
│   ├── categories.sql
│   ├── events.sql
│   ├── donations.sql
│   ├── requests.sql
│   ├── audits.sql
│   ├── verifications.sql
│   └── giveandgo_schema.sql
└── README.md
```

## Producción en la Nube (TiDB Cloud Serverless)

El entorno productivo de **Give&Go** (`https://giveandgoco.netlify.app`) persiste sus datos en **TiDB Cloud Serverless** (puerto `4000`, `DB_SSL=true`, base `giveandgo_v2` con 21 tablas base + tabla `password_resets` auto-creada por `backend/src/config/db.ts` y 5 vistas SQL).

Para migrar el esquema completo y datos semilla (`database/giveandgo_full_xampp.sql`) desde la raíz del proyecto:
```bash
# Validación previa sin escritura
npm run db:migrate -- --dry-run

# Migración real hacia TiDB Cloud Serverless (:4000 TLS)
npm run db:migrate
```

## Instrucciones de Instalación Local (MySQL / phpMyAdmin / XAMPP)

1. Iniciar el servicio **MySQL** en XAMPP o Docker.
2. Abrir **phpMyAdmin** (`http://localhost/phpmyadmin`) e importar `database/giveandgo_full_xampp.sql`, o conectarse por consola:
   ```bash
   mysql -u root -p < database/giveandgo_full_xampp.sql
   ```

## Credenciales por Defecto (Entorno de Desarrollo)

- **Administrador:** `admin@giveandgo.com` / `Admin123*`
- **Voluntario:** `carlos@volunteer.com` / `User123*`
- **Beneficiario:** `juan@beneficiary.com` / `User123*`
- **Organización:** `contacto@manosporkennedy.org` / `User123*`
