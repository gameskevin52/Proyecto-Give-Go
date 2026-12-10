# Give&Go — Frontend Mobile (React Native + Expo)

Aplicación móvil oficial de **Give&Go** desarrollada con **React Native** y **Expo**, estructurada estrictamente bajo la arquitectura modular por features con separación completa de vistas, controladores, estilos, modelos y servicios.

## Estructura del Proyecto

```text
frontend_mobile/
│
├── assets/
│   ├── fonts/
│   ├── icons/
│   └── images/
│
├── src/
│   ├── config/
│   │   ├── api.ts              # Configuración de Axios con interceptor de JWT
│   │   ├── env.ts              # Constantes de entorno y claves de AsyncStorage
│   │   └── theme.ts            # Tokens de diseño (colores, tipografía, spacing)
│   │
│   ├── navigation/
│   │   ├── AppNavigator.tsx    # Enrutador principal autenticado/no autenticado
│   │   ├── AuthNavigator.tsx   # Pila de autenticación
│   │   ├── BottomTabNavigator.tsx # Pestañas inferiores dinámicas según rol
│   │   ├── DrawerNavigator.tsx # Enrutador de cajón lateral
│   │   └── types.ts            # Tipado de navegación React Navigation
│   │
│   ├── features/
│   │   ├── auth/               # Registro e inicio de sesión
│   │   │   ├── views/          # Pantallas de presentación visual
│   │   │   ├── controllers/    # Custom hooks con la lógica y validación
│   │   │   ├── services/       # Clientes HTTP hacia endpoints de usuario
│   │   │   ├── models/         # Tipos TypeScript del dominio
│   │   │   ├── styles/         # Estilos aislados con StyleSheet.create
│   │   │   └── components/     # Encabezados y logos
│   │   ├── events/             # Jornadas y convocatorias
│   │   ├── donations/          # Donaciones monetarias y en especie
│   │   ├── profile/            # Perfil de usuario y edición
│   │   ├── notifications/      # Alertas y notificaciones del sistema
│   │   └── beneficiary/        # Solicitudes de asistencia para beneficiarios
│   │
│   ├── shared/
│   │   ├── components/         # Botones, tarjetas, inputs, modales y loaders
│   │   ├── hooks/              # useDebounce y utilidades reactivas
│   │   ├── utils/              # Formateadores de moneda COP y fechas
│   │   └── constants/          # Constantes compartidas
│   │
│   ├── services/
│   │   ├── api/                # Cliente HTTP unificado
│   │   ├── storage/            # Envoltorio seguro para AsyncStorage
│   │   └── logger/             # Servicio de depuración y registro
│   │
│   └── store/
│       ├── auth/               # Contexto global de sesión y persistencia
│       ├── user/               # Estado de perfil
│       └── app/                # Estado global de la aplicación
│
├── App.tsx                     # Componente raíz con AuthProvider
├── app.json                    # Manifiesto Expo SDK 52 (owner: gameskevin52) + permisos GPS
├── eas.json                    # Perfiles EAS Build (preview APK -> https://giveandgoco.netlify.app/api)
├── package.json                # Dependencias móviles y script build:apk
├── tsconfig.json               # Configuración TypeScript
└── README.md
```

## Conexión a Producción y Compilación de APK (Expo EAS)

### 1. Generar el APK Android Conectado a Producción
Por defecto, `app.json` (`owner: "gameskevin52"`) y `eas.json` (`preview` / `production`) apuntan automáticamente a la API desplegada en **Netlify**: `https://giveandgoco.netlify.app/api`.

```bash
cd frontend_mobile
npm install
npm install -g eas-cli
eas login               # Iniciar sesión con la cuenta gameskevin52
npm run build:apk       # Ejecuta: eas build --platform android --profile preview
```

### 2. Pruebas Rápidas con Expo Go
```bash
cd frontend_mobile
npx expo start --clear
```
1. Descarga **Expo Go** desde Google Play Store (Android) o App Store (iOS).
2. Escanea el código QR: la app se conectará directamente al backend productivo en `https://giveandgoco.netlify.app/api`.

### 3. Modo Desarrollo Local (Opcional con XAMPP / `localhost:3000`)
Si deseas apuntar temporalmente a un servidor local en desarrollo, configura en `frontend_mobile/.env`:
```env
EXPO_PUBLIC_API_URL=http://<TU_IP_LAN>:3000/api
```

