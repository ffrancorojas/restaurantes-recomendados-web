# Restaurantes recomendados — PWA web

Aplicación web instalable construida con React, TypeScript y Vite. Usa el mismo backend NestJS, PostgreSQL, Firebase Authentication y sesiones que el proyecto móvil.

## Desarrollo

Para arrancar el entorno completo en local desde este repositorio:

```powershell
npm run local
```

El comando usa el backend del repositorio hermano `restaurantes-recomendados`, levanta PostgreSQL con Docker, aplica migraciones pendientes y carga restaurantes mock si la base local está vacía. Fuerza tanto la API como el frontend a `localhost` y el backend rechaza el bypass de login si la base no es local. En ese modo, el login se omite y aparece un banner de desarrollo. Los mocks y los cambios que hagas se guardan en el volumen local de Docker; no se conectan a la base ni a la API remotas.

Requisitos: Node.js, npm y Docker Desktop iniciado. El primer arranque puede tardar mientras instala dependencias y crea la base local.

Para arrancar solo el frontend con configuración manual:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Completa las variables de Firebase Web en `.env`. En Firebase Authentication añade `localhost` y el dominio público en Authorized domains. Configura el backend para aceptar `http://localhost:5173` en `CORS_ORIGINS`.

## Producción

```powershell
npm run build
```

Publica `dist` mediante HTTPS. El manifest, service worker y prompt de instalación están incluidos.

## Backend reutilizado

Este repositorio no contiene una copia del backend: consume `http://localhost:3000/api/v1` o la URL configurada en `VITE_API_URL`. Por tanto, los datos, usuarios, autenticación Google y sesiones son los mismos que en la app móvil.
