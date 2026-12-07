# CLAUDE.md — Reglas del proyecto

Este archivo define las reglas que cualquier asistente de IA (y cualquier integrante del equipo) debe seguir al trabajar en este repositorio.

## 1. Contexto

- Proyecto universitario de **integración de sistemas** con arquitectura **cliente-servidor**.
- Monorepo simple: `/backend` (API REST) y `/frontend` (SPA).
- El repositorio parte de un **boilerplate genérico** creado antes del evento. Toda lógica de dominio se escribe después y debe quedar registrada en `BITACORA_IA.md` si fue asistida por IA.

## 2. Stack obligatorio

| Capa | Tecnología |
|------|------------|
| Backend | Node.js 20+, Express 5, MySQL 8 (`mysql2/promise`), JWT (`jsonwebtoken`), `bcryptjs`, `dotenv`, `cors`, `axios` |
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS v4 (mobile-first) |
| Puertos | Backend `4000` · Frontend `5173` |

No se agregan dependencias nuevas sin justificarlas en el PR o en la bitácora.

## 3. Arquitectura del backend

```
backend/
├── server.js              # Arranque HTTP (único lugar que llama a listen)
├── app.js                 # Construye la app Express (middlewares + rutas). Sin listen.
├── config/
│   ├── env.js             # Lectura y validación de variables de entorno
│   └── db.js              # Pool mysql2/promise + helper query()
├── middlewares/
│   ├── auth.js            # authenticate (JWT) + authorize(...roles)
│   ├── errorHandler.js    # notFound + errorHandler centralizado
│   └── validate.js        # Validación mínima de campos requeridos
├── controllers/           # Reciben req/res, delegan en services
├── services/              # Lógica de negocio y acceso a datos
├── routes/                # Definición de endpoints (*.routes.js)
├── utils/
│   ├── AppError.js        # Error HTTP tipado
│   └── httpLogger.js      # Cliente axios que audita llamadas a APIs externas
└── database/schema.sql    # DDL de la base de datos
```

Reglas:

1. **Capas**: `routes → controllers → services → db`. Un controller nunca escribe SQL; una ruta nunca contiene lógica.
2. **SQL siempre parametrizado** (`?` placeholders). Prohibido concatenar entrada del usuario en consultas.
3. **Llamadas a APIs externas solo mediante `utils/httpLogger.js`** (`createHttpClient`). Nunca usar `axios` directamente en services: así toda integración queda registrada en `logs_integracion`.
4. **Configuración solo desde `config/env.js`**. No leer `process.env` en otros módulos.
5. Módulos ES (`import/export`), `async/await`, sin callbacks.

## 4. Manejo centralizado de errores HTTP

- Los errores esperados se lanzan con `AppError`:
  ```js
  throw AppError.notFound('Recurso no encontrado');
  throw AppError.badRequest('Datos inválidos', { campo: 'email' });
  ```
- Express 5 propaga automáticamente los errores de handlers `async`; **no** usar `try/catch` solo para reenviar con `next(err)`.
- `middlewares/errorHandler.js` es el **único** lugar que responde errores. Formato estándar:
  ```json
  { "ok": false, "error": { "code": "NOT_FOUND", "message": "...", "details": null } }
  ```
- Respuestas exitosas: `{ "ok": true, "data": ... }`.
- Errores 5xx no exponen stack ni mensajes internos en producción (`NODE_ENV=production`).
- Códigos usados: 400 validación · 401 sin token/token inválido · 403 rol insuficiente · 404 no existe · 409 conflicto · 422 regla de negocio · 500 inesperado · 502 fallo de API externa.

## 5. Arquitectura del frontend

```
frontend/src/
├── api/client.ts          # Instancia axios + interceptores (JWT, 401)
├── context/AuthContext.tsx
├── routes/ProtectedRoute.tsx  # Protección por sesión y por rol
├── layouts/MainLayout.tsx     # Header + navegación inferior móvil
├── pages/                 # Una página por ruta
├── components/            # Componentes reutilizables
└── types/                 # Tipos compartidos
```

Reglas:

1. Toda petición HTTP usa `api` de `src/api/client.ts`.
2. Diseño **mobile-first**: estilos base para móvil, `md:`/`lg:` para pantallas grandes.
3. Componentes funcionales + hooks; tipado estricto (sin `any` salvo justificación).
4. Rutas privadas envueltas en `<ProtectedRoute roles={[...]}>`.

## 6. Convenciones de código limpio

- Nombres descriptivos en español para dominio, inglés aceptado para términos técnicos; mantener consistencia por archivo.
- Archivos: `kebab` o `camelCase` en backend (`auth.routes.js`), `PascalCase.tsx` para componentes React.
- Funciones cortas (≈ < 40 líneas) y con una sola responsabilidad.
- Sin código muerto, sin `console.log` de depuración en commits (usar logs de arranque o de error únicamente).
- Nunca commitear `.env`, credenciales, tokens ni datos personales reales.
- Comentarios para explicar el *por qué*, no el *qué*.

## 7. Bitácora de IA (OBLIGATORIO)

Las bases del hackathon (sección 11) exigen declarar las herramientas de IA y su finalidad.

**Cada vez que un asistente de IA genere o modifique un módulo importante** (endpoint, servicio, modelo de datos, página, componente, configuración, script SQL), **debe agregar una fila a `BITACORA_IA.md`** en la misma tarea, con:

| Campo | Contenido |
|-------|-----------|
| Fecha | `AAAA-MM-DD` |
| Herramienta | Nombre y modelo (p. ej. *Claude Code — Claude Opus 5.5*) |
| Módulo / archivos | Rutas afectadas |
| Tipo | Generación · Modificación · Revisión · Documentación · Pruebas |
| Finalidad | Qué se buscaba y por qué |
| Verificación humana | Quién revisó y cómo (pendiente si aún no) |

Una tarea no está terminada mientras la bitácora no esté actualizada.

## 8. Verificación antes de dar algo por terminado

- `cd backend && npm run dev` arranca sin errores en el puerto 4000 y `GET /api/health` responde.
- `cd frontend && npm run build` compila sin errores de TypeScript.
- Si se tocó la base de datos, actualizar `backend/database/schema.sql`.
