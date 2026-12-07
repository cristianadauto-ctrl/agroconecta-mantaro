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
| 6 | 2026-12-07 | [Integrante] | Claude Code — Claude Opus 5.5 (con navegador) | `backend/database/data/*.json` | Investigación | Buscar en el SIEA de MIDAGRI los boletines SISAP del 04/12/2026, transcribir precios y abastecimiento, y obtener coordenadas reales de 14 distritos con Open-Meteo Geocoding | Pendiente: cotejar 5 precios con el PDF original |
| 7 | 2026-12-07 | [Integrante] | Claude Code — Claude Opus 5.5 | `backend/database/schema.sql`, `backend/scripts/seed.js`, `backend/services/*`, `backend/controllers/agro.controller.js`, `backend/routes/agro.routes.js` | Generación | Dominio: lotes, pedidos con transacción y máquina de estados, trazabilidad con QR, clima Open-Meteo con alerta de helada, precios de referencia y panel admin | Pendiente |
| 8 | 2026-12-07 | [Integrante] | Claude Code — Claude Opus 5.5 | `frontend/src/pages/*`, `frontend/src/components/agro.tsx`, `frontend/src/api/agro.ts` | Generación | Pantallas por rol: oferta, mis lotes + QR, pedidos, precios, trazabilidad pública, inicio con clima, admin | Pendiente |
| 9 | 2026-12-07 | [Integrante] | Claude Code — Claude Opus 5.5 | `backend/scripts/test-api.js`, `docs/PRUEBAS_FUNCIONALES.md`, `README.md` | Pruebas / Documentación | 13 pruebas de API (incluida la concurrencia), recorrido de la interfaz en el navegador y corrección del desfase horario (BUG-01) | Pendiente |

| 10 | 2026-12-07 | [Integrante] | Claude Code — Claude Opus 5.5 | `backend/services/simulador.service.js`, `rutas.service.js`, `indicadores.service.js`, `middlewares/security.js`, `scripts/seed.js`, `frontend/src/pages/SimuladorPage.tsx`, `AdminPage.tsx`, `PrivacidadPage.tsx` | Generación | Cerrar brechas frente a la rúbrica del Track 2: modelo cuantitativo de canales (CE01), integración OSRM, indicadores y CSV (CES02/CG05), seguridad y despliegue (CES03), privacidad y accesibilidad (CG04) | Pendiente: verificar a mano el ejemplo del simulador |
| 11 | 2026-12-07 | [Integrante] | Claude Code — Claude Opus 5.5 | `docs/EVIDENCIAS_RUBRICA.md`, `MODELO_CUANTITATIVO.md`, `INFRAESTRUCTURA.md`, `PROYECTO_TI.md`, `GUIA_DEFENSA.md` | Documentación | Relacionar cada competencia de la rúbrica con su evidencia y preparar la defensa individual | Pendiente: cotizar los costos de PROYECTO_TI §3 |

### Tipos
Ideación · Generación · Modificación · Revisión · Depuración · Documentación · Pruebas

### Verificación humana (cómo llenarla)
"Revisado por [rol]: ejecuté [prueba / caso CP-xx], leí el código y puedo explicarlo" — no basta con "funciona".
