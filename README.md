# BRIVA

Aplicación móvil de productividad y gestión de actividades con funciones de gamificación, bloqueo de apps y notificaciones.

---

## Tabla de Contenidos

- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos previos](#requisitos-previos)
- [Backend (NestJS)](#backend-nestjs)
  - [Instalación](#instalación-backend)
  - [Variables de entorno](#variables-de-entorno-backend)
  - [Ejecución](#ejecución-backend)
- [Frontend (Expo / React Native)](#frontend-expo--react-native)
  - [Instalación](#instalación-frontend)
  - [Variables de entorno](#variables-de-entorno-frontend)
  - [Ejecución en desarrollo](#ejecución-en-desarrollo)
  - [Build con EAS](#build-con-eas)
- [APK de prueba](#apk-de-prueba)

---

## Estructura del proyecto

```
briva/
├── backend/          # API REST -- NestJS + TypeORM + PostgreSQL
└── frontend/         # App móvil -- Expo (React Native)
```

---

## Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 18.x o superior |
| npm | 9.x o superior |
| PostgreSQL | 14+ |
| Expo CLI | `npm i -g expo-cli` |
| EAS CLI | `npm i -g eas-cli` (solo para builds) |
| Android Studio / Xcode | Para emuladores locales |

---

## Backend (NestJS)

El backend está desplegado en **Azure App Service** y disponible en:

```
https://briva-backend-dgdne9cpgme2eadb.mexicocentral-01.azurewebsites.net/api
```

La documentación interactiva (Swagger/Scalar) está en:

```
https://briva-backend-dgdne9cpgme2eadb.mexicocentral-01.azurewebsites.net/api/docs
```

### Instalación (backend)

```bash
cd backend
npm install
```

### Variables de entorno (backend)

Copia el archivo de ejemplo y completa los valores:

```bash
cp .env.example .env
```

Contenido de `.env`:

```env
NODE_ENV=development
PORT=3000

# Base de datos PostgreSQL
DATABASE_URL=postgresql://usuario:password@host:puerto/database

# JWT 
JWT_ACCESS_SECRET=genera_una_clave_secreta_larga
JWT_ACCESS_EXPIRES_IN=15m

JWT_REFRESH_SECRET=genera_otra_clave_secreta_diferente
JWT_REFRESH_EXPIRES_IN=7d

# IA para verificación de actividades (Google Gemini)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-1.5-flash

# Supabase Storage (para fotos de verificación)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=verification-photos

# Google Calendar OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
```

### Ejecución (backend)

```bash
# Modo desarrollo con hot-reload
npm run dev

# Modo producción
npm run build
npm run start:prod
```

El servidor se levanta por defecto en `http://localhost:3000`.
La documentación Swagger está disponible en `http://localhost:3000/api/docs`.

---

## Frontend (Expo / React Native)

### Instalación (frontend)

```bash
cd frontend
npm install
```

### Variables de entorno (frontend)

Crea un archivo `.env` en la raíz del proyecto frontend:

```env
# URL de la API del backend (ajusta la IP/dominio según tu entorno)
API_URL=http://192.168.1.x:3000/api 
o "https://briva-backend-dgdne9cpgme2eadb.mexicocentral-01.azurewebsites.net/api"
EXPO_PUBLIC_API_URL=http://192.168.1.x:3000/api
```

> **Nota:** Si usas el emulador de Android, la IP del host de tu máquina suele ser `10.0.2.2`. En dispositivo físico usa la IP local de tu computadora. Para apuntar al backend en Azure usa la URL del App Service.

### Ejecución en desarrollo

La app incluye módulos nativos de Android (bloqueo de aplicaciones, notificaciones push con Firebase). Por eso el comportamiento varía según plataforma:

#### Android

Se requiere tener instalado el **development build** en el dispositivo o emulador. No funciona con Expo Go.

```bash
# Compila e instala el dev client nativo (primera vez)
npx expo run:android

# Las siguientes veces solo inicia el servidor Metro
npm run android
```

#### iOS

En iOS se puede ejecutar normalmente sin necesidad del development build (Sin acceso a bloqueo de aplicaciones):

```bash
npx expo start
```

Luego escanea el QR con la app Expo Go desde tu iPhone.

### Build con EAS

El proyecto está configurado con [Expo Application Services (EAS)](https://expo.dev/eas) bajo la cuenta `briva-teams`.

```bash
# Autenticarse en Expo
eas login

# Build de desarrollo (APK interno)
eas build --profile development --platform android

# Build de preview (APK para pruebas internas)
eas build --profile preview --platform android

# Build de producción (AAB para Google Play)
eas build --profile production --platform android
```

Los perfiles disponibles están en `eas.json`:

| Perfil | Tipo de distribución | Uso |
|---|---|---|
| `development` | internal | Dev client con debugger |
| `preview` | internal | APK para QA / testers |
| `production` | store | Envío a Google Play |

---

## APK de prueba

Puedes descargar la última build de desarrollo directamente desde Expo:

🔗 [Descargar APK -- Build #6772c823](https://expo.dev/accounts/briva-teams/projects/BRIVA/builds/6772c823-222e-4fc1-a7fe-76598ceb17c2)

---

## Módulos principales

**Backend**
- `auth` -- Registro, login y refresh tokens
- `activities` -- CRUD de actividades, reprogramación automática, cron jobs
- `timer` -- Sesiones de temporizador simple y Pomodoro
- `verification` -- Verificación de actividades por foto e IA
- `gamification` -- Puntos, rachas e historial
- `notifications` -- Push notifications vía Firebase Cloud Messaging
- `config` -- Configuración de usuario y apps bloqueadas

**Frontend**
- `AppBlocker` -- Módulo nativo Android para bloquear aplicaciones por horario
- `Notificaciones` -- Push notifications vía Expo Notifications + Firebase
- `Verificación` -- Fotos de verificación de tareas con almacenamiento en Supabase
- `Gamificación` -- Pantalla de logros y estadísticas

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React Native 0.81 · Expo 54 · TypeScript · Zustand |
| Backend | NestJS 11 · TypeORM · PostgreSQL |
| Hosting backend | Azure App Service |
| Autenticación | JWT (access + refresh) · Passport |
| Almacenamiento | Supabase Storage |
| AI | Google Gemini 1.5 Flash |
| Notificaciones | Firebase Cloud Messaging |
| Build | EAS (Expo Application Services) |