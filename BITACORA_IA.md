# Bitácora de uso de Inteligencia Artificial

Registro exigido por la sección 11 de las bases del III Hackathon (declaración de herramientas de IA y su finalidad).
Cada fila corresponde a un módulo importante generado o modificado con asistencia de IA. Ver reglas en `CLAUDE.md` §7.

**Cómo registrar:** quien usó la IA agrega la fila al terminar la tarea (o se la pasa al rol de Documentación). Sin prompts con datos personales, credenciales ni información institucional.

| # | Fecha | Integrante | Herramienta | Módulo / archivos | Tipo | Finalidad | Verificación humana |
|---|-------|-----------|-------------|-------------------|------|-----------|---------------------|
| 1 | 2026-12-07 | Preparación previa | Claude Code — Claude Opus 5.5 | `CLAUDE.md`, `BITACORA_IA.md`, `README.md`, `.gitignore` | Documentación | Definir reglas de arquitectura, convenciones y plantillas de documentación del boilerplate genérico | Pendiente |
| 2 | 2026-12-07 | Preparación previa | Claude Code — Claude Opus 5.5 | `backend/` (app, server, config, middlewares, auth, logs, schema.sql) | Generación | Boilerplate genérico de API REST: conexión MySQL, JWT con roles, manejo centralizado de errores | Pendiente |
| 3 | 2026-12-07 | Preparación previa | Claude Code — Claude Opus 5.5 | `backend/utils/httpLogger.js`, `backend/scripts/test-http-logger.js` | Generación | Cliente axios que registra en `logs_integracion` cada llamada a APIs externas (método, endpoint, código HTTP, resumen) | Pendiente |
| 4 | 2026-12-07 | Preparación previa | Claude Code — Claude Opus 5.5 | `frontend/` (Vite, Tailwind, cliente axios, AuthContext, ProtectedRoute, MainLayout, páginas base) | Generación | Boilerplate genérico de SPA mobile-first con sesión JWT y rutas protegidas por rol | Pendiente |
| 5 | 2026-12-07 | Preparación previa | Claude Code — Claude Opus 5.5 | `docs/PLAN_HACKATHON.md`, `docs/MATRIZ_APORTES.md`, `docs/PRUEBAS_FUNCIONALES.md`, `README.md` | Documentación | Planificación del equipo: propuesta MVP, matriz de 9 roles, cronograma y plantillas de entregables (sin código de dominio) | Pendiente |

### Tipos
Ideación · Generación · Modificación · Revisión · Depuración · Documentación · Pruebas

### Verificación humana (cómo llenarla)
"Revisado por [rol]: ejecuté [prueba / caso CP-xx], leí el código y puedo explicarlo" — no basta con "funciona".
