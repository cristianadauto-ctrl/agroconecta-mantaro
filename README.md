# [Nombre del proyecto]

> **Equipo:** [Nombre del equipo] · **Track:** [Inicial / Intermedio / Avanzado] · **Reto:** [Nombre del reto]
> III Hackathon en Ingeniería de Sistemas y Computación 2026 — UPLA

[Una frase: qué hace la solución y para quién.]

**Demo:** [enlace a video / presentación] · **Plan del equipo:** [`docs/PLAN_HACKATHON.md`](docs/PLAN_HACKATHON.md)

---

## 0. Problema, solución y alcance

### 0.1 Problema
[2–4 líneas con al menos una fuente verificable.]

### 0.2 Usuarios beneficiarios
| Actor | Necesidad | Qué hace en el sistema |
|-------|-----------|------------------------|
| [Productor] | | |
| [Comprador] | | |

### 0.3 Propuesta de solución y alcance
- **Incluye (MVP):** [...]
- **No incluye:** [...]

### 0.4 Historias de usuario
| ID | Historia | Criterios de aceptación | Estado |
|----|----------|-------------------------|--------|
| HU-01 | Como [actor] quiero [acción] para [beneficio] | | ✅ / 🟡 / ❌ |

### 0.5 Modelo de datos
[Diagrama ER (imagen en `docs/`) + enlace a `backend/database/schema.sql`.]

### 0.6 Evidencia de integración de servicios
| Servicio externo | Para qué | Evidencia |
|------------------|----------|-----------|
| [Open-Meteo] | [Pronóstico de helada por zona] | Captura de `/admin` y consulta a `logs_integracion` |

### 0.7 Pruebas y validación
Resumen: __ casos ejecutados, __ aprobados. Detalle en [`docs/PRUEBAS_FUNCIONALES.md`](docs/PRUEBAS_FUNCIONALES.md).

---

## 1. Arquitectura

Arquitectura **cliente-servidor** en un monorepo simple:

```
┌──────────────────────┐   HTTP/JSON + JWT   ┌──────────────────────┐   SQL   ┌──────────┐
│  frontend (SPA)      │ ──────────────────► │  backend (API REST)  │ ──────► │ MySQL 8  │
│  React + Vite + TS   │ ◄────────────────── │  Node 20 + Express 5 │         └──────────┘
│  Tailwind (mobile)   │                     │                      │  axios (httpLogger)
│  :5173               │                     │  :4000               │ ──────► APIs externas
└──────────────────────┘                     └──────────────────────┘   └─► logs_integracion
```

| Carpeta | Contenido |
|---------|-----------|
| `backend/config` | Variables de entorno validadas (`env.js`) y pool MySQL (`db.js`) |
| `backend/middlewares` | `auth.js` (JWT + roles), `errorHandler.js` (errores centralizados), `validate.js` |
| `backend/routes` → `controllers` → `services` | Capas de la API |
| `backend/utils/httpLogger.js` | Cliente axios que registra cada llamada externa en `logs_integracion` |
| `backend/database/schema.sql` | DDL de la base de datos |
| `frontend/src/api/client.ts` | Axios con interceptor JWT y cierre de sesión en 401 |
| `frontend/src/routes/ProtectedRoute.tsx` | Rutas protegidas por sesión y por rol |
| `frontend/src/layouts/MainLayout.tsx` | Layout responsivo con barra de navegación inferior en móvil |

Endpoints base:

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/health` | — | Estado de la API y de la BD |
| POST | `/api/auth/register` | — | Registro (`nombre`, `email`, `password`) → rol `usuario` |
| POST | `/api/auth/login` | — | Login (`email`, `password`) → `{ user, token }` |
| GET | `/api/auth/me` | Bearer | Perfil del usuario autenticado |
| GET | `/api/logs-integracion` | Bearer + `admin` | Auditoría de llamadas a APIs externas |

Formato de respuesta: `{ "ok": true, "data": ... }` o `{ "ok": false, "error": { "code", "message", "details" } }`.

Reglas de arquitectura y convenciones: ver [`CLAUDE.md`](CLAUDE.md).

---

## 2. Instalación local

**Requisitos:** Node.js 20+, npm, MySQL 8 en ejecución.

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # en Windows PowerShell: Copy-Item .env.example .env
#    → edita .env: DB_USER, DB_PASSWORD y JWT_SECRET
npm run db:init             # crea la BD y las tablas (usuarios, logs_integracion)
npm run dev                 # http://localhost:4000

# 2. Frontend (otra terminal)
cd frontend
npm install
cp .env.example .env        # opcional: los valores por defecto funcionan en local
npm run dev                 # http://localhost:5173
```

En desarrollo, Vite redirige `/api/*` a `http://localhost:4000`, por lo que no hace falta configurar CORS para el frontend local.

### Crear un usuario administrador

El registro público siempre asigna el rol `usuario`. Para promover una cuenta:

```sql
UPDATE usuarios SET rol = 'admin' WHERE email = 'tu@correo.com';
```

(Vuelve a iniciar sesión para obtener un token con el nuevo rol.)

### Guía rápida de verificación

| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| 1 | `npm run dev` en `backend` | `✔ API escuchando en http://localhost:4000` y `✔ MySQL conectado` |
| 2 | Abrir `http://localhost:4000/api/health` | `"status":"up","database":"ok"` |
| 3 | Abrir `http://localhost:4000/api/no-existe` | 404 con `"code":"NOT_FOUND"` |
| 4 | `npm run dev` en `frontend`, abrir `http://localhost:5173` | Redirige a `/login` |
| 5 | Registrarse desde `/registro` | Entra al panel; tarjetas *API* y *Base de datos* en verde |
| 6 | Visitar `/admin` con rol `usuario` | Redirige a `/no-autorizado` (403) |
| 7 | Promover a `admin`, volver a entrar, visitar `/admin` | Lista de logs de integración |
| 8 | `npm run test:http-logger` en `backend` | Tabla con 2 registros (200 y 404) en `logs_integracion` |
| 9 | Reducir la ventana a ancho móvil | Barra de navegación inferior visible |
| 10 | `npm run build` en `frontend` | Compila sin errores de TypeScript |

---

## 3. Variables de entorno

### Backend (`backend/.env`)

| Variable | Ejemplo | Descripción |
|----------|---------|-------------|
| `NODE_ENV` | `development` | `development` o `production` (oculta detalles de error) |
| `PORT` | `4000` | Puerto de la API |
| `CORS_ORIGIN` | `http://localhost:5173` | Orígenes permitidos, separados por coma |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | Servidor MySQL |
| `DB_USER` / `DB_PASSWORD` | `root` / — | Credenciales MySQL |
| `DB_NAME` | `hackathon_db` | Base de datos (la crea `npm run db:init`) |
| `DB_CONNECTION_LIMIT` | `10` | Tamaño del pool |
| `JWT_SECRET` | *(cadena aleatoria ≥ 16)* | Clave de firma de tokens — **obligatoria** |
| `JWT_EXPIRES_IN` | `8h` | Vigencia del token |
| `BCRYPT_SALT_ROUNDS` | `10` | Coste de hashing de contraseñas |
| `EXTERNAL_API_TIMEOUT_MS` | `10000` | Timeout de `httpLogger` |
| `LOG_RESPONSE_MAX_LENGTH` | `500` | Longitud máxima del resumen guardado |

### Frontend (`frontend/.env`)

| Variable | Ejemplo | Descripción |
|----------|---------|-------------|
| `VITE_API_URL` | `/api` | URL base de la API (`/api` usa el proxy de Vite) |
| `VITE_APP_NAME` | `Mi Proyecto` | Nombre mostrado en la cabecera |

---

## 4. Declaración de boilerplate genérico previo

Conforme a la sección 10 de las bases (*"los componentes elaborados antes del evento podrán utilizarse únicamente como recursos genéricos y deberán declararse"*), declaramos que **antes del evento** se preparó únicamente la siguiente base genérica, **sin lógica de dominio ni relación con ningún reto**:

- Estructura del monorepo, configuración de Vite, TypeScript y Tailwind.
- Conexión a MySQL, lectura de variables de entorno y script `db:init`.
- Autenticación genérica (registro, login, perfil) con JWT, bcrypt y roles.
- Manejo centralizado de errores HTTP y validación mínima de campos.
- Cliente `httpLogger` para auditar llamadas a APIs externas (tabla `logs_integracion`).
- Frontend: cliente Axios, contexto de sesión, rutas protegidas por rol, layout responsivo y páginas base (login, registro, perfil, 403, 404, logs).
- Documentación base: `CLAUDE.md`, `BITACORA_IA.md`, este `README.md`.

Commit/etiqueta de referencia del boilerplate: `[completar, p. ej. v0-boilerplate]`.
Todo lo desarrollado **durante la jornada** (modelo de datos del dominio, endpoints, pantallas e integraciones del reto) se registra en el historial de commits posterior a esa etiqueta.

---

## 5. Declaración de herramientas de IA utilizadas

Conforme a la sección 11 de las bases. El detalle por módulo está en [`BITACORA_IA.md`](BITACORA_IA.md).

| Herramienta | Finalidad | Módulos |
|-------------|-----------|---------|
| Claude Code (Claude Opus 5.5) | Generación del boilerplate genérico y documentación base | Ver bitácora, entradas 1–4 |
| [Herramienta] | [Finalidad] | [Módulos] |

El equipo revisó, comprende y puede explicar todo el código generado, y asume la responsabilidad por su exactitud y seguridad.

---

## 6. Equipo y aportes

Resumen aquí; detalle verificable en [`docs/MATRIZ_APORTES.md`](docs/MATRIZ_APORTES.md).

| Integrante | Rol principal / secundario | Aporte principal |
|------------|----------------------------|------------------|
| [Nombre] | [Coordinación / Presentación] | [Descripción] |

## 7. Bibliotecas y fuentes de terceros

Express, mysql2, jsonwebtoken, bcryptjs, dotenv, cors, axios, React, React Router, Vite, Tailwind CSS, TypeScript (todas con licencia MIT o compatible). [Agregar APIs y datos externos utilizados.]

## 8. Checklist de entregables (Track Intermedio)

| Entregable (bases §9) | Dónde está | ✔ |
|-----------------------|-----------|---|
| Descripción del problema y beneficiarios | README §0.1–0.2 | ⬜ |
| Propuesta de solución y alcance | README §0.3 | ⬜ |
| Requerimientos / historias de usuario | README §0.4 | ⬜ |
| Diseño de arquitectura | README §1 + `docs/` | ⬜ |
| Modelo y base de datos | README §0.5 + `backend/database/` | ⬜ |
| Prototipo web funcional | `frontend/` + `backend/` | ⬜ |
| Evidencia de integración de servicios | README §0.6 | ⬜ |
| Pruebas funcionales documentadas | `docs/PRUEBAS_FUNCIONALES.md` | ⬜ |
| Repositorio + README con instrucciones | README §2 | ⬜ |
| Presentación para la demostración | [enlace] | ⬜ |
| Funciones y aportes de cada integrante | `docs/MATRIZ_APORTES.md` | ⬜ |
| Declaración de herramientas, fuentes, bibliotecas, datos e IA | README §4, §5, §7 + `BITACORA_IA.md` | ⬜ |
