# Matriz de funciones y aportes por integrante

> Entregable común (bases §9.1): "Relación de funciones y aportes de cada integrante".
> Completar al cierre (bloque 3). Cada fila debe poder verificarse en el repositorio (commits, PRs, archivos).

## 1. Integrantes y roles

| Integrante | Código | Ciclo | Rol principal | Rol secundario | Usuario GitHub |
|------------|--------|-------|---------------|----------------|----------------|
| A — [Nombre] | [Código] | V | Coordinación | Presentación y demostración | [@usuario] |
| B — [Nombre] | [Código] | V | Análisis del problema | Pruebas | [@usuario] |
| C — [Nombre] | [Código] | V | Diseñador de solución | Programación (frontend) | [@usuario] |
| D — [Nombre] | [Código] | V | Programación (backend) | Infraestructura y seguridad | [@usuario] |
| E — [Nombre] | [Código] | V | Gestión de datos | Documentación | [@usuario] |

> No registrar DNI ni correos en el repositorio público (bases §11: sin datos personales no autorizados).

## 2. Aportes verificables

| Integrante | Aporte | Archivos / evidencia | HU relacionada | Commits / PR |
|------------|--------|----------------------|----------------|--------------|
| A | Tablero, priorización MoSCoW, guion de demo | `docs/PLAN_HACKATHON.md`, presentación | — | #[PR] |
| B | Historias de usuario y casos de prueba | `docs/PRUEBAS_FUNCIONALES.md` | HU-01…08 | #[PR] |
| C | Pantallas de catálogo, pedidos y página QR | `frontend/src/pages/...` | HU-02, 03, 06 | #[PR] |
| D | Módulos lotes/pedidos, integración Open-Meteo, permisos | `backend/services/...` | HU-01, 03, 04, 07 | #[PR] |
| E | Modelo ER, schema y seed, README | `backend/database/...`, `README.md` | Todas | #[PR] |

## 3. Matriz RACI por entregable del Track Intermedio

R = responsable · A = aprueba · C = consultado · I = informado

| Entregable | A | B | C | D | E |
|------------|---|---|---|---|---|
| Descripción del problema y beneficiarios | A | **R** | C | I | C |
| Requerimientos / historias de usuario | A | **R** | C | C | I |
| Diseño de arquitectura | A | C | **R** | C | C |
| Modelo y base de datos | I | C | C | C | **R/A** |
| Prototipo web funcional | A | C | **R** | **R** | C |
| Evidencia de integración de servicios | I | C | C | **R** | C |
| Pruebas funcionales documentadas | A | **R** | C | C | I |
| README y declaración de IA | A | C | C | C | **R** |
| Presentación y demo | **R** | C | C | C | C |
