# Plan de equipo — Agroconecta Mantaro (Track Intermedio)

> Documento de planificación interna. No es código del producto: el producto se desarrolla **durante la jornada** (bases §10).
> Elaborado con apoyo de IA (Claude Code) — registrado en `BITACORA_IA.md`.

---

## 0. Configuración del equipo

| Decisión | Valor | Por qué |
|----------|-------|---------|
| Integrantes | **5 (confirmado)** — A, B, C, D, E según §2.1 | Máximo permitido; cubre los 9 roles con 2 roles por persona (A–E) |
| Stack | El boilerplate ya preparado: Node 20 + Express + MySQL 8 + React/Vite/TS + Tailwind | Ya probado; nadie aprende tecnología nueva el día del evento |
| Tipo de prototipo | **Web responsive (mobile-first)** | Cumple "web o móvil" sin el costo de compilar apps nativas |
| Enfoque del reto | **Pedidos + inventario + trazabilidad por lote con QR** | Cubre 3 de los 4 ejes del reto en un solo flujo demostrable |
| Integraciones externas | **Open-Meteo** (clima/heladas, sin API key) + **generación de QR** + *(opcional)* **OSRM** (distancia de ruta) | Gratuitas, sin registro, estables; todas pasan por `httpLogger` → evidencia automática |
| Control de versiones | GitHub, rama `main` protegida + ramas `feat/*`, PR revisado por otra persona | Evidencia de aporte individual por commits |

---

## 1. Propuesta: "AgroConecta Mantaro"

### 1.1 Problema
Los pequeños productores del Valle del Mantaro (Sicaya, Chupaca, Concepción, Jauja, Huayucachi, Pucará…) venden principalmente a **acopiadores intermediarios** que fijan el precio, sin visibilidad de la demanda de mercados y restaurantes de Huancayo. Los compradores, por su parte, **no saben qué hay disponible, de dónde viene ni cuándo se cosechó**, y no tienen forma de verificar el origen del producto (papa nativa, alcachofa, maíz amiláceo, quinua, haba, arveja).

> ⚠ El rol de **Análisis** debe sustentar este problema con al menos 2 fuentes verificables (MIDAGRI, INEI – Censo Nacional Agropecuario, Gobierno Regional de Junín, notas de prensa locales). No inventar cifras.

### 1.2 Actores / usuarios beneficiarios

| Actor | Necesidad principal | Rol en el sistema |
|-------|--------------------|-------------------|
| **Productor** (agricultor / asociación) | Publicar su cosecha y recibir pedidos directos a mejor precio | `productor` |
| **Comprador** (puesto del mercado mayorista, restaurante, bodega, acopiador formal) | Encontrar oferta disponible y saber su origen | `comprador` |
| **Consumidor final** | Verificar el origen de lo que compra escaneando un QR | Público (sin cuenta) |
| **Administrador** (municipalidad / asociación / ONG) | Supervisar operaciones e integraciones | `admin` |

### 1.3 Flujo principal de valor (el que se demuestra en vivo)

```
Productor publica LOTE ──► Comprador busca y hace PEDIDO ──► Productor ACEPTA
   (producto, kg, precio,       (descuenta inventario          │
    zona, fecha cosecha)          en transacción)              ▼
        │                                             Estados: aceptado → despachado → entregado
        ▼                                                      │ (cada cambio = evento de trazabilidad)
  Código QR del lote ◄──────────────────────────────────────────┘
        │
        ▼
Consumidor escanea QR ──► Página pública: origen, productor, fecha de cosecha,
                          clima en la zona (Open-Meteo), historial del lote
```

### 1.4 Alcance MVP (MoSCoW)

| Prioridad | Funcionalidad |
|-----------|---------------|
| **Must** | Registro/login con roles (ya en boilerplate) · CRUD de lotes del productor · catálogo con filtros (producto, zona) · crear pedido con descuento de inventario · flujo de estados del pedido · historial de trazabilidad · QR por lote + página pública de verificación · integración Open-Meteo |
| **Should** | Alerta de helada (temp. mínima < 2 °C en los próximos días) en el panel del productor · dashboard admin con totales y logs de integración |
| **Could** | Distancia/tiempo estimado de transporte (OSRM) · mapa con Leaflet + OpenStreetMap · enlace de contacto por WhatsApp (`wa.me`) |
| **Won't (esta vez)** | Pagos en línea · app nativa · chat en tiempo real · precios oficiales en tiempo real |

### 1.5 Integraciones de servicios

| Servicio | Uso | Endpoint de ejemplo | Evidencia |
|----------|-----|---------------------|-----------|
| **Open-Meteo** (obligatoria) | Clima actual y pronóstico de mínima por zona del lote; alerta de helada | `https://api.open-meteo.com/v1/forecast?latitude=-12.06&longitude=-75.21&daily=temperature_2m_min&timezone=America/Lima` | Fila en `logs_integracion` + captura en `/admin` |
| **Generador de QR** | Imagen QR que apunta a `/trazabilidad/:codigo` | Librería `qrcode` (local) o `api.qrserver.com` vía `httpLogger` | QR impreso escaneado en la demo |
| **OSRM** (opcional) | Distancia zona → Huancayo | `https://router.project-osrm.org/route/v1/driving/{lon1},{lat1};{lon2},{lat2}` | Log de integración |
| **API REST propia** | Frontend ↔ backend con JWT | `/api/...` | Colección de pruebas (Thunder Client / Postman) |

> Regla del repo: toda llamada externa usa `createHttpClient` de `backend/utils/httpLogger.js`. Así cada integración queda auditada sin esfuerzo extra.

### 1.6 Historias de usuario (borrador para refinar en el bloque 1)

| ID | Historia | Criterios de aceptación |
|----|----------|-------------------------|
| HU-01 | Como **productor**, quiero publicar un lote con producto, kg, precio, zona y fecha de cosecha para ofrecerlo a compradores | Cantidad y precio > 0; fecha de cosecha ≤ hoy; se genera código de trazabilidad único |
| HU-02 | Como **comprador**, quiero filtrar lotes disponibles por producto y zona para encontrar oferta | Solo muestra lotes con stock > 0; filtros combinables |
| HU-03 | Como **comprador**, quiero hacer un pedido de un lote para comprar directamente al productor | No se puede pedir más que el stock; el stock se descuenta de forma atómica |
| HU-04 | Como **productor**, quiero aceptar o rechazar pedidos para controlar mis ventas | Rechazar devuelve el stock; solo el dueño del lote puede cambiar el estado |
| HU-05 | Como **productor/comprador**, quiero ver el estado del pedido (pendiente → aceptado → despachado → entregado) | Transiciones inválidas devuelven 422; cada cambio registra un evento |
| HU-06 | Como **consumidor**, quiero escanear el QR de un lote para conocer su origen | Página pública sin login; muestra productor, zona, cosecha e historial |
| HU-07 | Como **productor**, quiero ver el pronóstico de temperatura mínima de mi zona para prevenir heladas | Datos de Open-Meteo; si la API falla, la página sigue funcionando con un aviso |
| HU-08 | Como **admin**, quiero ver los logs de integración y totales para supervisar la plataforma | Solo rol `admin`; muestra código HTTP y tiempo de respuesta |

### 1.7 Modelo de datos propuesto

```
usuarios (ya existe) ─┬─< lotes >── productos
   id, nombre, email,  │     id, productor_id, producto_id, zona_id,
   rol, telefono*      │     cantidad_kg, disponible_kg, precio_kg,
                       │     fecha_cosecha, codigo_trazabilidad (único), estado
zonas                  │
   id, nombre, distrito, provincia, latitud, longitud   (Sicaya, Chupaca, Jauja…)
                       │
                       └─< pedidos ──< pedido_detalle >── lotes
                             id, comprador_id, estado, total, created_at
                                         pedido_id, lote_id, cantidad_kg, precio_kg
eventos_trazabilidad
   id, lote_id, pedido_id (nullable), tipo, descripcion, usuario_id, created_at
logs_integracion (ya existe)
```

Decisiones a defender: `disponible_kg` separado de `cantidad_kg`; precio copiado en `pedido_detalle` (histórico); descuento de stock con `UPDATE ... WHERE disponible_kg >= ?` dentro de una transacción; `codigo_trazabilidad` aleatorio no secuencial (no adivinable).

### 1.8 Datos de prueba (seed)
Zonas reales con coordenadas aproximadas, catálogo de 8–10 productos del valle, 2 productores, 2 compradores, 1 admin, 6 lotes. **Datos ficticios**: nada de DNI, teléfonos ni nombres reales (bases §11).

---

## 2. Matriz de los 9 roles

### 2.1 Asignación recomendada

| Integrante | Rol principal | Rol secundario | Por qué se agrupan |
|------------|--------------|----------------|--------------------|
| **A** | 1. Coordinación | 9. Presentación y demostración | Quien coordina conoce todo el producto → mejor narrador |
| **B** | 2. Análisis del problema | 7. Pruebas | Los criterios de aceptación que escribe se convierten en casos de prueba |
| **C** | 3. Diseñador de solución | 4. Programación (frontend) | Diseña pantallas y las implementa |
| **D** | 4. Programación (backend + integraciones) | 6. Infraestructura y seguridad | JWT, roles, validación y `.env` viven en el backend |
| **E** | 5. Gestión de datos | 8. Documentación | Modelo, SQL y seed alimentan directamente README y diagramas |

- **Cómo asignar las letras:** D = quien más domina Node/SQL · C = quien mejor maneja React/CSS · E = el más ordenado con modelos y redacción · A = quien mejor se comunica y decide · B = el más crítico/detallista.
- **Si alguien falta el día del evento:** E absorbe Documentación + Datos, B asume Infraestructura (checklist) y A asume Pruebas de UI.
- **Regla de oro:** todos programan algo y todos hacen commits con su usuario (evidencia de aporte individual).

### 2.2 Detalle por rol

#### 1. Coordinación
- **Objetivo:** que el equipo entregue un MVP funcional a tiempo, priorizando lo que se demuestra.
- **Tareas:** crear el tablero (GitHub Projects/Trello) con las HU; facilitar el kickoff y los check-ins de cada hito; decidir recortes de alcance (MoSCoW); proteger el *feature freeze* (17:30) y el *code freeze* (18:30); revisar PRs de integración; vigilar la bitácora de IA.
- **Entregables:** tablero con tareas asignadas · acta breve de decisiones · matriz de aportes (`docs/MATRIZ_APORTES.md`) · registro de hitos cumplidos.
- **Preguntas de defensa:**
  - ¿Qué funcionalidad recortaron y con qué criterio?
  - ¿Cómo distribuyeron el trabajo para no bloquearse entre backend y frontend?
  - ¿Qué riesgo apareció durante la jornada y cómo lo resolvieron?
  - ¿Cómo comprueban que cada integrante aportó?

#### 2. Análisis del problema
- **Objetivo:** delimitar el problema real del Valle del Mantaro y traducirlo en requerimientos verificables.
- **Tareas:** redactar problema y beneficiarios con fuentes; definir actores; escribir y priorizar historias de usuario con criterios de aceptación; validar que el flujo de demo responda al problema; preparar 1 slide de "problema + impacto".
- **Entregables:** descripción del problema y beneficiarios (README §1) · historias de usuario con criterios · alcance MVP (in/out).
- **Preguntas de defensa:**
  - ¿Quién es exactamente el usuario y qué dato respalda que existe el problema?
  - ¿Por qué un productor usaría esto en lugar de vender al acopiador?
  - ¿Qué limitación de conectividad o alfabetización digital consideraron?
  - ¿Qué dejaron fuera del alcance y por qué?

#### 3. Diseñador de solución
- **Objetivo:** definir la arquitectura y la experiencia de uso coherentes con el problema.
- **Tareas:** diagrama de arquitectura (cliente–API–BD–servicios externos); diagrama de flujo del pedido y su máquina de estados; wireframes mobile-first de 5 pantallas (catálogo, detalle de lote, mis pedidos, panel productor, página pública QR); definir contrato de la API (rutas, request/response) junto con Programación.
- **Entregables:** diagrama de arquitectura · diagrama de estados del pedido · wireframes · tabla de endpoints.
- **Preguntas de defensa:**
  - ¿Por qué arquitectura cliente-servidor con API REST y no otra?
  - ¿Qué pasa si Open-Meteo no responde? ¿Dónde está ese manejo?
  - ¿Por qué mobile-first para este usuario?
  - ¿Cómo escalaría la solución a toda la región Junín?

#### 4. Programación
- **Objetivo:** implementar el flujo principal de punta a punta respetando la arquitectura del repo.
- **Tareas (backend):** módulos `lotes`, `pedidos`, `trazabilidad`, `clima` (routes → controllers → services); transacción de pedido; validación de transiciones de estado; integración Open-Meteo con `httpLogger`.
  **Tareas (frontend):** páginas de catálogo, crear lote, pedidos, panel productor con clima, página pública `/trazabilidad/:codigo`; generación/visualización del QR.
- **Entregables:** código fuente funcional en el repo · PRs revisados · colección de endpoints probados.
- **Preguntas de defensa:**
  - Muéstranos el código que descuenta el stock: ¿qué pasa si dos compradores piden a la vez?
  - ¿Cómo viaja el token JWT desde el login hasta un endpoint protegido?
  - ¿Por qué separar controllers y services?
  - ¿Qué parte generó la IA y cómo la verificaste?

#### 5. Gestión de datos
- **Objetivo:** un modelo relacional consistente y datos de prueba realistas.
- **Tareas:** modelo entidad-relación; `schema.sql` con PK/FK, índices y restricciones; script de seed con datos ficticios del valle; consultas para el dashboard (ventas por producto, pedidos por estado); apoyar consultas complejas del backend.
- **Entregables:** diagrama ER · `backend/database/schema.sql` actualizado · `seed.sql` · diccionario de datos breve.
- **Preguntas de defensa:**
  - ¿Por qué guardaron el precio en `pedido_detalle` si ya está en `lotes`?
  - ¿Qué índices crearon y para qué consulta?
  - ¿Cómo garantizan la integridad si se elimina un lote con pedidos?
  - ¿Cómo se reconstruye la trazabilidad de un lote con SQL?

#### 6. Infraestructura y seguridad
- **Objetivo:** que el sistema sea reproducible y no tenga vulnerabilidades evidentes.
- **Tareas:** repo y ramas; `.env` fuera del repo; verificar que todas las rutas tienen `authenticate`/`authorize` correctos (un productor no puede editar el lote de otro); SQL parametrizado; contraseñas con bcrypt; revisar que la página pública QR no expone datos personales; preparar plan B de demo (BD local con seed + capturas/video si falla la red).
- **Entregables:** checklist de seguridad (README) · matriz de permisos rol × endpoint · instrucciones de despliegue/ejecución verificadas en una máquina limpia.
- **Preguntas de defensa:**
  - ¿Qué impide que un comprador cambie el estado de un pedido ajeno?
  - ¿Dónde se guarda el secreto JWT y qué pasa si se filtra?
  - ¿Cómo evitan inyección SQL?
  - ¿Qué datos muestra la página pública y por qué no muestran el teléfono del productor?

#### 7. Pruebas
- **Objetivo:** demostrar con evidencia que el producto cumple las historias de usuario.
- **Tareas:** convertir criterios de aceptación en casos de prueba; probar endpoints (Thunder Client/Postman) incluyendo casos negativos (stock insuficiente, rol incorrecto, token vencido); pruebas funcionales en la UI en móvil y escritorio; registrar bugs en el tablero; re-probar tras correcciones; prueba de la integración caída (desconectar red).
- **Entregables:** `docs/PRUEBAS_FUNCIONALES.md` con casos, resultado y captura · colección exportada de API · lista de bugs encontrados/corregidos.
- **Preguntas de defensa:**
  - ¿Qué caso de prueba falló y cómo se corrigió?
  - ¿Cómo probaron la concurrencia o el stock insuficiente?
  - ¿Qué no alcanzaron a probar?
  - ¿Cómo verificaron la integración externa?

#### 8. Documentación
- **Objetivo:** que un jurado pueda entender, ejecutar y evaluar el proyecto solo con el repositorio.
- **Tareas:** mantener README (problema, solución, arquitectura, instalación, variables, endpoints, pruebas, equipo, IA); consolidar diagramas; mantener `BITACORA_IA.md` con lo que reporta cada integrante; declarar bibliotecas, APIs y datos usados; verificar que las instrucciones funcionan siguiendo el README desde cero.
- **Entregables:** README completo · `BITACORA_IA.md` · declaración de herramientas y fuentes · carpeta `docs/` ordenada.
- **Preguntas de defensa:**
  - Si clono el repo, ¿qué pasos sigo para ejecutarlo?
  - ¿Qué herramientas de IA usaron, para qué y cómo verificaron lo generado?
  - ¿Qué componentes existían antes del evento?
  - ¿Qué licencias tienen las bibliotecas que usan?

#### 9. Presentación y demostración
- **Objetivo:** comunicar problema → solución → evidencia en el tiempo asignado, sin fallos en vivo.
- **Tareas:** guion de demo con datos preparados (usuarios y lotes del seed); presentación de 6–8 diapositivas; ensayar 2 veces con cronómetro; asignar a cada integrante una parte de la exposición; QR impreso o en otra pantalla para escanear con el celular; video corto de respaldo.
- **Entregables:** presentación · guion de demo · video/capturas de respaldo.
- **Preguntas de defensa:**
  - ¿Cuál es el impacto concreto para un productor de Sicaya?
  - ¿Qué mejorarían con un mes más?
  - ¿Cómo se sostendría económicamente la plataforma?
  - ¿Qué diferencia su solución de un grupo de WhatsApp?

### 2.3 Guion sugerido de la demo (≈ 6 min)
1. **Problema** (45 s) — Análisis.
2. **Arquitectura** (45 s) — Diseño (diagrama + integraciones).
3. **Demo en vivo** (3 min) — Presentación: productor publica lote → alerta de helada → comprador pide → productor acepta/despacha → escanear QR con el celular → historial.
4. **Evidencia** (1 min) — Pruebas + Infraestructura: tabla de casos, log de integración en `/admin`, matriz de permisos.
5. **Cierre** (30 s) — Coordinación: impacto, mejoras, declaración de IA.

---

## 3. Cronograma de la jornada

Basado en el programa oficial (bases §8). Los **hitos** (◆) son check-ins de 5 minutos liderados por Coordinación.

### Antes del evento (permitido: preparación, no producto)
- Instalar en **todas** las laptops: Node 20, MySQL 8, Git, VS Code; clonar el boilerplate y confirmar que arranca (`/api/health` en verde).
- Etiquetar el boilerplate como `v0-boilerplate` en GitHub.
- Acordar roles, leer este plan, practicar Git (ramas, PR, resolver conflictos).
- Llevar: cargador, extensión, celular con lector QR, hotspot de respaldo.

### Bloque 0 · 8:00–10:00 — Registro, inauguración, presentación de retos
- Escuchar con atención las condiciones oficiales (formatos de entrega, hora de cierre, tiempo de demo). **Documentación** las anota.
- 9:45–10:00: Coordinación confirma la asignación de roles y crea el tablero.

### Bloque 1 · 10:00–13:00 — Comprensión, diseño e inicio del desarrollo

| Hora | Análisis + Pruebas (B) | Diseño + Frontend (C) | Backend + Infra (D) | Datos + Docs (E) | Coordinación + Demo (A) |
|------|-----------------------|----------------------|---------------------|------------------|------------------------|
| 10:00–10:45 | Problema, actores, HU + criterios | Flujo y estados del pedido | Repo, ramas, `.env`, protección de `main` | Modelo ER (borrador) | Facilita, prioriza MoSCoW |
| ◆ 10:45 | **Hito 1: HU + modelo + contrato API aprobados** (todos) | | | | |
| 10:45–13:00 | Casos de prueba desde criterios | Wireframes → páginas: catálogo, crear lote | Módulo `lotes` (CRUD) + `zonas`/`productos` | `schema.sql` + `seed.sql` (prioridad: **11:15**) | Tablero, diagramas con C, primeras slides |
| ◆ 12:45 | **Hito 2: crear y listar lotes funciona de punta a punta** | | | | |

**Dependencia crítica:** D y C no pueden integrar sin el `schema.sql` de E → E lo entrega primero (11:15), el seed puede venir después. Mientras tanto, C trabaja con datos simulados (mock) que respeten el contrato de la API.

### Receso · 13:00–13:45
Coordinación revisa el tablero y reajusta el alcance si el Hito 2 no se cumplió.

### Bloque 2 · 13:45–18:30 — Desarrollo, integración, pruebas y validación

| Hora | B | C | D | E | A |
|------|---|---|---|---|---|
| 13:45–15:30 | Prueba API de lotes; casos negativos | Páginas: pedido, mis pedidos | Módulo `pedidos` (transacción + estados) + `eventos_trazabilidad` | Consultas del dashboard; ayuda en SQL de pedidos | Integra PRs, desbloquea |
| ◆ 15:30 | **Hito 3: flujo pedido completo (crear → aceptar → entregado)** | | | | |
| 15:30–17:30 | Pruebas funcionales en UI (móvil/escritorio), registro de bugs | Página pública QR + panel con clima | Integración **Open-Meteo** + QR; revisión de permisos por rol | README: arquitectura, modelo, endpoints | Slides + guion de demo |
| ◆ 17:30 | **Hito 4 — FEATURE FREEZE:** no se agregan funcionalidades, solo corrección de errores | | | | |
| 17:30–18:30 | Re-prueba tras correcciones; capturas de evidencia | Pulido visual y textos | Bugs; checklist de seguridad | Bitácora de IA consolidada; matriz de aportes | Primer ensayo de demo |

### Bloque 3 · 18:30–20:00 — Cierre de producto y preparación de la presentación
- **18:30 CODE FREEZE** → merge final a `main`, etiqueta `v1-entrega`.
- Infra (D): ejecutar el README desde cero en otra laptop (prueba de reproducibilidad).
- Pruebas (B): ejecutar la batería final y llenar `PRUEBAS_FUNCIONALES.md`.
- Docs (E): verificar que estén todos los entregables (checklist §4 de las plantillas).
- Demo (A): 2 ensayos cronometrados; grabar video de respaldo; cargar el seed limpio para la demo.
- **Todos:** cada uno ensaya la respuesta a las preguntas de su rol (§2.2) y sabe explicar **un archivo de código que escribió**.

### Bloque 4 · 20:00–21:00 — Demostración y defensa
- Seguir el guion §2.3. Cada integrante habla al menos una vez.
- Si falla internet: BD local con seed + aviso de que Open-Meteo responde con caché/mensaje + mostrar el log previo en `/admin`.

### Mapa de dependencias (resumen)

```
Análisis (HU) ─► Diseño (contrato API, estados) ─► Programación
Datos (schema.sql 11:15) ─────────────────────────► Programación backend ─► Frontend (integración real)
Análisis (criterios) ─► Pruebas (casos) ─► ejecución tras cada hito
Programación (features) ─► Pruebas ─► Correcciones ─► Feature freeze 17:30
Todo ─► Documentación + Presentación ─► Code freeze 18:30 ─► Demo
```

---

## 4. Riesgos y planes de contingencia

| Riesgo | Mitigación |
|--------|-----------|
| Falla la red del laboratorio | Hotspot de respaldo; todo funciona en local; capturas del log de integración tomadas antes |
| MySQL no arranca en alguna laptop | Se verifica antes del evento; una laptop "servidor" compartida por red local |
| Conflictos de Git | Ramas por módulo, PRs pequeños, archivos distintos por persona |
| Alcance demasiado grande | MoSCoW: si a las 15:30 no hay flujo de pedido, se recortan *Should/Could* |
| Integrante no puede defender su parte | Cada uno explica su módulo a otro compañero en el bloque 3 |
| Uso de IA no declarado | Cada uno reporta a Documentación al terminar cada tarea asistida |
