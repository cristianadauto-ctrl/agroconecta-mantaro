# AgroConecta Mantaro

[![Pruebas](https://github.com/cristianadauto-ctrl/agroconecta-mantaro/actions/workflows/pruebas.yml/badge.svg)](https://github.com/cristianadauto-ctrl/agroconecta-mantaro/actions/workflows/pruebas.yml)

> Proyecto de equipo para la III Hackathon en Ingeniería de Sistemas y Computación 2026 de la UPLA. Track Intermedio (integración de sistemas), reto Agroconecta Mantaro.

Plataforma web (mobile-first) que conecta a **productores del Valle del Mantaro** con **compradores** (mercados, restaurantes, bodegas): publicación de lotes, pedidos con control de inventario, **trazabilidad por QR**, **precios de referencia oficiales de MIDAGRI** y **alerta de heladas** por zona.

| Oferta de lotes | Trazabilidad por QR |
|---|---|
| <img src="docs/capturas/oferta.webp" alt="Lista de lotes con precio, zona y stock" width="260"> | <img src="docs/capturas/trazabilidad.webp" alt="Origen e historial de un lote" width="260"> |

Capturas con datos de demostración.

**Plan del equipo:** [`docs/PLAN_HACKATHON.md`](docs/PLAN_HACKATHON.md) · **Evidencias por competencia (rúbrica):** [`docs/EVIDENCIAS_RUBRICA.md`](docs/EVIDENCIAS_RUBRICA.md)

| Documento | Contenido |
|-----------|-----------|
| [`docs/EVIDENCIAS_RUBRICA.md`](docs/EVIDENCIAS_RUBRICA.md) | Las 11 competencias del Track 2 con su evidencia y el recorrido de la demo |
| [`docs/MODELO_CUANTITATIVO.md`](docs/MODELO_CUANTITATIVO.md) | Modelo de canales de venta, escenarios, indicadores y optimización de la base de datos |
| [`docs/INFRAESTRUCTURA.md`](docs/INFRAESTRUCTURA.md) | Topología, despliegue, disponibilidad y controles de seguridad |
| [`docs/PROYECTO_TI.md`](docs/PROYECTO_TI.md) | Objetivos, alcance, costos, viabilidad, actores, ética, innovación y riesgos |
| [`docs/PRUEBAS_FUNCIONALES.md`](docs/PRUEBAS_FUNCIONALES.md) | 20 pruebas automatizadas, 8 pruebas manuales y bugs corregidos |
| [`docs/GUIA_DEFENSA.md`](docs/GUIA_DEFENSA.md) | Preparación para la defensa individual (Instrumento 4) |

---

## 0. Problema, solución y alcance

### 0.1 Problema
Junín es una de las principales regiones que abastecen de papa a Lima: el **04/12/2026** aportó **552 t de las 2,095 t** de papa que ingresaron al Gran Mercado Mayorista de Lima (MIDAGRI-SISAP). Ese mismo día la papa Yungay se cotizó a **S/ 3.58/kg** en el mercado mayorista, con una variación de **+24.3 %** respecto al día anterior. El precio que recibe el productor en chacra es menor, porque se descuentan el transporte y la intermediación. El pequeño productor vende sin saber cuánto vale su producto en el mercado, y el comprador no puede verificar de dónde viene lo que compra.

Fuentes:
- MIDAGRI-DGESEP-DEIA, *Boletín diario PAPA: comercialización, abastecimiento y precios*, 04/12/2026 — [sisap-papa-04dic26.pdf](https://siea.midagri.gob.pe/files/datos_estadisticas/diarias/papa/2026/12/sisap-papa-04dic26.pdf)
- MIDAGRI-DGESEP-DEIA, *GMML — Abastecimiento y precios de principales productos*, 04/12/2026 — [sisap-ingreso-gmml-04dic26.pdf](https://siea.midagri.gob.pe/files/datos_estadisticas/diarias/mml/2026/12/sisap-ingreso-gmml-04dic26.pdf)
- Portal SIEA de MIDAGRI — [siea.midagri.gob.pe](https://siea.midagri.gob.pe/publicaciones/datos-y-estadisticas-agrarias)

### 0.2 Usuarios beneficiarios
| Actor | Necesidad | Qué hace en el sistema |
|-------|-----------|------------------------|
| **Productor** (agricultor / asociación) | Vender directo y a precio justo; proteger su cultivo | Publica lotes, compara su precio con el oficial, acepta/despacha pedidos, ve el pronóstico de heladas de su zona |
| **Comprador** (mercado, restaurante, bodega) | Encontrar oferta y conocer su origen | Filtra oferta por producto/zona, hace pedidos, confirma recepción |
| **Consumidor final** | Verificar el origen de lo que compra | Escanea el QR del saco y ve origen, fecha de cosecha e historial (sin cuenta) |
| **Administrador** | Supervisar la plataforma | Ve indicadores y el log de integraciones |

### 0.3 Propuesta de solución y alcance
- **Incluye (MVP):**
  - Registro con rol y autenticación JWT.
  - Lotes con código de trazabilidad.
  - Catálogo con filtros.
  - Pedidos con descuento atómico de stock.
  - Máquina de estados del pedido.
  - Historial de trazabilidad.
  - Código QR y página pública.
  - Precios de referencia MIDAGRI.
  - Pronóstico y alerta de helada (Open-Meteo).
  - Panel de administración.
- **No incluye:** pagos en línea, app nativa, chat, actualización automática diaria de precios MIDAGRI (los precios se importan desde el boletín).

### 0.4 Historias de usuario
| ID | Historia | Criterios de aceptación | Estado |
|----|----------|-------------------------|--------|
| HU-01 | Como **productor** quiero publicar un lote para ofrecerlo a compradores | Cantidad y precio > 0; cosecha ≤ hoy; código único aleatorio | ✅ |
| HU-02 | Como **comprador** quiero filtrar lotes por producto y zona | Solo lotes activos con stock | ✅ |
| HU-03 | Como **comprador** quiero pedir un lote | No más que el stock; descuento atómico | ✅ |
| HU-04 | Como **productor** quiero aceptar o rechazar pedidos | Rechazar devuelve stock; solo el dueño | ✅ |
| HU-05 | Como **productor/comprador** quiero seguir el estado del pedido | Transiciones inválidas → 422; cada cambio genera evento | ✅ |
| HU-06 | Como **consumidor** quiero escanear un QR y ver el origen | Sin login; sin datos personales | ✅ |
| HU-07 | Como **productor** quiero ver el riesgo de helada de mi zona | Datos Open-Meteo; si falla, la app sigue | ✅ |
| HU-08 | Como **admin** quiero ver indicadores y logs de integración | Solo rol admin | ✅ |
| HU-09 | Como **productor** quiero comparar mi precio con el precio oficial | Referencia MIDAGRI-SISAP por kg | ✅ |
| HU-10 | Como **productor** quiero saber en qué canal gano más y cuál es mi precio mínimo | 3 canales × 3 escenarios; distancias reales; precio de equilibrio | ✅ |
| HU-11 | Como **admin** quiero indicadores de demanda, cobertura y tiempos, y exportarlos | KPI, gráficos, alerta de cobertura < 7 días, CSV | ✅ |
| HU-12 | Como **productor mayor** quiero agrandar el texto | Botón A+ que guarda la preferencia | ✅ |

### 0.5 Modelo de datos
Esquema completo en [`backend/database/schema.sql`](backend/database/schema.sql).

```
usuarios ─┬─< lotes >── productos ──< precios_referencia   (MIDAGRI)
          │     │  └──── zonas                              (coordenadas reales)
          │     └─< eventos_trazabilidad
          └─< pedidos ─< pedido_detalle >── lotes
logs_integracion  (auditoría de APIs externas)
```

Decisiones clave:
- `disponible_kg` está separado de `cantidad_kg`.
- `pedido_detalle` guarda una copia del precio al momento del pedido (histórico).
- El stock se descuenta con `UPDATE … WHERE disponible_kg >= ?` dentro de una transacción, así no hay sobreventa.
- El código de trazabilidad es aleatorio: no se puede adivinar.

### 0.6 Integración de servicios y datos reales
| Fuente / servicio | Para qué | Cómo se integra | Evidencia |
|-------------------|----------|-----------------|-----------|
| **Open-Meteo Forecast API** | Temperatura actual, mín./máx. a 3 días y alerta de helada por distrito | En tiempo real vía `httpLogger` (caché de 30 min) | Tabla `logs_integracion` y panel `/admin` |
| **OSRM (OpenStreetMap)** | Distancia y tiempo reales por carretera de cada distrito a Huancayo y a Lima, para el simulador | En tiempo real vía `httpLogger` (caché permanente; si falla, estimación) | Tabla `logs_integracion` y `/admin` |
| **Open-Meteo Geocoding (GeoNames)** | Coordenadas y altitud reales de 14 distritos del valle | Consultada el 07/12/2026 → [`zonas-mantaro.json`](backend/database/data/zonas-mantaro.json) | Archivo con la fuente |
| **MIDAGRI-SISAP (boletines diarios)** | Precios mayoristas oficiales de 17 productos del valle | Transcritos del boletín del 04/12/2026 → [`midagri-gmml-2026-12-04.json`](backend/database/data/midagri-gmml-2026-12-04.json) | Página `/precios` con la fuente |
| **qrcode** (librería local) | QR que apunta a `/t/<código>` | `GET /api/trazabilidad/:codigo/qr` | QR escaneable |

> Los precios MIDAGRI son **mayoristas en Lima** (no son precios en chacra). La app los muestra como referencia, con su fecha y su fuente.

### 0.7 Pruebas y validación
**20/20 casos automatizados aprobados** (`npm run test:api`). GitHub Actions los repite en cada cambio. Incluyen:
- Concurrencia: 2 pedidos simultáneos que juntos superan el stock; solo uno pasa.
- La fórmula del simulador, verificada a mano.
- El bloqueo por fuerza bruta en el login.
- Las cabeceras de seguridad. Detalle en [`docs/PRUEBAS_FUNCIONALES.md`](docs/PRUEBAS_FUNCIONALES.md).

---

## 1. Arquitectura

```
┌──────────────────────┐   HTTP/JSON + JWT   ┌──────────────────────────┐   SQL   ┌──────────┐
│  frontend (SPA)      │ ──────────────────► │  backend (API REST)      │ ──────► │ MySQL 8  │
│  React + Vite + TS   │ ◄────────────────── │  Node 20 + Express 5     │         └──────────┘
│  Tailwind (mobile)   │                     │  routes→controllers→     │  httpLogger (axios)
│  :5173               │                     │  services→db  :4000      │ ──────► Open-Meteo
└──────────────────────┘                     └──────────────────────────┘    └─► logs_integracion
        ▲  QR → /t/<código> (público)
   Consumidor (celular)
```

### Endpoints

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/health` | Público | Estado de la API y de la BD |
| POST | `/api/auth/register` | Público | Registro (`rol`: productor \| comprador) |
| POST | `/api/auth/login` | Público | Login → `{ user, token }` |
| GET | `/api/auth/me` | Autenticado | Perfil |
| GET | `/api/zonas`, `/api/productos`, `/api/precios-referencia` | Autenticado | Catálogos y precios MIDAGRI |
| GET | `/api/lotes?productoId=&zonaId=` | Autenticado | Oferta disponible |
| GET | `/api/lotes/mios` | productor | Mis lotes |
| POST | `/api/lotes` | productor | Publicar lote |
| PATCH | `/api/lotes/:id/estado` | productor dueño | Pausar o reactivar |
| GET | `/api/pedidos` | Autenticado | Pedidos según rol |
| POST | `/api/pedidos` | comprador | Crear pedido `{ items:[{loteId,cantidadKg}] }` |
| PATCH | `/api/pedidos/:id/estado` | productor / comprador del pedido | Cambiar estado (ver máquina de estados) |
| GET | `/api/clima/:zonaId` | Autenticado | Pronóstico Open-Meteo + alerta de helada |
| GET | `/api/trazabilidad/:codigo` | **Público** | Origen e historial del lote |
| GET | `/api/trazabilidad/:codigo/qr` | **Público** | PNG del QR |
| GET | `/api/simulador/supuestos` | Autenticado | Supuestos por defecto del modelo |
| POST | `/api/simulador` | productor / admin | Simulación de canales de venta (OSRM + MIDAGRI) |
| GET | `/api/admin/resumen` | admin | Totales |
| GET | `/api/admin/indicadores` | admin | KPI, serie diaria, zonas, precio contra referencia, cobertura |
| GET | `/api/admin/reportes/ventas.csv` | admin | Reporte de ventas para Excel |
| GET | `/api/logs-integracion` | admin | Auditoría de integraciones |

**Máquina de estados del pedido**

```
pendiente ──(productor)──► aceptado ──(productor)──► despachado ──(comprador)──► entregado
    ├──(productor)──► rechazado   (devuelve stock)
    └──(comprador)──► cancelado   (devuelve stock)
```

Reglas de arquitectura y convenciones: ver [`CLAUDE.md`](CLAUDE.md).

---

## 2. Instalación local

**Requisitos:** Node.js 20+, MySQL 8 en ejecución.

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
#    → edita .env: DB_USER, DB_PASSWORD y JWT_SECRET
npm run db:reset            # crea la BD, tablas, datos reales (zonas, precios) y datos demo
npm run dev                 # http://localhost:4000

# 2. Frontend (otra terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173

# 3. Pruebas (con el backend corriendo)
cd backend
npm run test:api            # 20 casos funcionales
```

### Usuarios de demostración (ficticios)
Contraseña de todos: `Demo2026!`

| Email | Rol |
|-------|-----|
| `productor@demo.pe` | productor (Sicaya) |
| `productora@demo.pe` | productor (Jauja / Concepción) |
| `comprador@demo.pe` | comprador |
| `restaurante@demo.pe` | comprador |
| `admin@demo.pe` | admin |

### Escanear el QR con un celular
En `backend/.env` pon `PUBLIC_APP_URL=http://<IP-de-tu-PC>:5173` y arranca el frontend con `npm run dev -- --host`. El celular debe estar en la misma red.

---

## 3. Variables de entorno

### Backend (`backend/.env`)

| Variable | Ejemplo | Descripción |
|----------|---------|-------------|
| `NODE_ENV` | `development` | `production` oculta detalles de error |
| `PORT` | `4000` | Puerto de la API |
| `CORS_ORIGIN` | `http://localhost:5173` | Orígenes permitidos |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | Servidor MySQL |
| `DB_USER` / `DB_PASSWORD` | `root` / — | Credenciales MySQL |
| `DB_NAME` | `agroconecta_db` | Base de datos |
| `JWT_SECRET` | *(aleatorio ≥ 16)* | Firma de tokens (**obligatoria**) |
| `JWT_EXPIRES_IN` | `8h` | Vigencia del token |
| `BCRYPT_SALT_ROUNDS` | `10` | Coste del hash |
| `PUBLIC_APP_URL` | `http://localhost:5173` | URL a la que apuntan los QR |
| `SERVE_FRONTEND` | `false` | `true` hace que el backend sirva `frontend/dist` (despliegue en un solo servidor) |
| `EXTERNAL_API_TIMEOUT_MS` | `10000` | Timeout de APIs externas |
| `LOG_RESPONSE_MAX_LENGTH` | `500` | Longitud del resumen en el log |

### Frontend (`frontend/.env`)

| Variable | Ejemplo | Descripción |
|----------|---------|-------------|
| `VITE_API_URL` | `/api` | URL base de la API (proxy de Vite) |
| `VITE_APP_NAME` | `AgroConecta Mantaro` | Nombre en la cabecera |

---

## 4. Declaración de boilerplate genérico previo

Conforme a la sección 10 de las bases, el commit con la etiqueta **`v0-boilerplate`** contiene solo la base genérica, sin lógica de dominio:
- Estructura del proyecto.
- Conexión a MySQL.
- Autenticación JWT con roles.
- Manejo de errores.
- `httpLogger`.
- Layout responsivo.
- Documentación base.

Todo el código del dominio (lotes, pedidos, trazabilidad, clima, precios, pantallas) está en los commits **posteriores** a esa etiqueta. Compáralos con `git diff v0-boilerplate`.

---

## 5. Declaración de herramientas de IA utilizadas

Conforme a la sección 11 de las bases. El detalle por módulo está en [`BITACORA_IA.md`](BITACORA_IA.md).

| Herramienta | Finalidad | Módulos |
|-------------|-----------|---------|
| Claude Code (Claude Opus 5.5) | Boilerplate, investigación de fuentes MIDAGRI, implementación del dominio, pruebas y documentación | Ver bitácora, entradas 1–11 |

El equipo revisó el código generado, debe poder explicarlo y asume la responsabilidad por su exactitud y seguridad.

---

## 6. Equipo y aportes

Los roles y el reparto de entregables están en [`docs/MATRIZ_APORTES.md`](docs/MATRIZ_APORTES.md).

## 7. Bibliotecas, datos y fuentes de terceros

- **Software (licencia MIT o compatible):** Express, mysql2, jsonwebtoken, bcryptjs, dotenv, cors, axios, qrcode, React, React Router, Vite, Tailwind CSS, TypeScript.
- **Datos:**
  - MIDAGRI-SISAP, boletines diarios del 04/12/2026 (fuente primaria: EMMSA).
  - Open-Meteo, pronóstico y geocodificación (datos CC BY 4.0; geocodificación basada en GeoNames).
  - OSRM, rutas por carretera (datos © colaboradores de OpenStreetMap, ODbL).
  - OpenStreetMap, enlace al mapa de origen.
- **Datos ficticios:** los usuarios y lotes de demostración son inventados; no contienen datos personales reales.

## 8. Checklist de entregables (Track Intermedio)

| Entregable (bases §9) | Dónde está | ✔ |
|-----------------------|-----------|---|
| Descripción del problema y beneficiarios | README §0.1–0.2 | ✅ |
| Propuesta de solución y alcance | README §0.3 | ✅ |
| Requerimientos / historias de usuario | README §0.4 | ✅ |
| Diseño de arquitectura | README §1 | ✅ |
| Modelo y base de datos | README §0.5 + `backend/database/` | ✅ |
| Prototipo web funcional | `frontend/` + `backend/` | ✅ |
| Evidencia de integración de servicios | README §0.6 + `/admin` | ✅ |
| Pruebas funcionales documentadas | `docs/PRUEBAS_FUNCIONALES.md` | ✅ |
| Repositorio + README con instrucciones | README §2 | ✅ |
| Declaración de herramientas, fuentes, bibliotecas, datos e IA | README §4, §5, §7 + `BITACORA_IA.md` | ✅ |
