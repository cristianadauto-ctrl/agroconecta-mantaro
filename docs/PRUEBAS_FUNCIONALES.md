# Pruebas funcionales documentadas

> Entregable específico del Track Intermedio. Responsable: rol de Pruebas.
> Cada caso nace de un criterio de aceptación de una historia de usuario.

**Entorno:** Windows 11, Node 24, MySQL 8.0.45, Chrome (panel del navegador) · **Fecha:** 2026-12-07 · **Versión probada:** rama `main`, después de `v0-boilerplate`

## 1. Pruebas automatizadas de API (`npm run test:api`)

Script: [`backend/scripts/test-api.js`](../backend/scripts/test-api.js). Se ejecuta sobre la base recién sembrada (`npm run db:reset`).

| ID | HU | Tipo | Caso | Resultado esperado | Resultado obtenido | Estado |
|----|----|------|------|--------------------|--------------------|--------|
| CP-01 | HU-01 | Positivo | Productor crea lote de 500 kg de papa Yungay a S/ 2.20 | 201 + código de 10 caracteres | Lote creado; referencia MIDAGRI S/ 3.58/kg | ✅ |
| CP-02 | HU-01 | Negativo | Lote con cantidad 0 | 400 | 400 "Datos del lote inválidos" | ✅ |
| CP-02b | HU-01 | Seguridad | Comprador intenta crear lote | 403 | 403 | ✅ |
| CP-03 | HU-03 | Positivo | Comprador pide 100 kg | 201; stock 500 → 400 | Pedido #1, S/ 220.00; stock 400 | ✅ |
| CP-04 | HU-03 | Negativo | Pedido de 900 kg con 400 disponibles | 422; stock sin cambios | 422 "Stock insuficiente de Papa Yungay" | ✅ |
| CP-04b | HU-03 | Concurrencia | 2 pedidos simultáneos de 300 kg sobre 400 kg | Uno 201, otro 422; stock 100 | Sin sobreventa; stock final 100 kg | ✅ |
| CP-05 | HU-04 | Seguridad | Otro productor intenta aceptar el pedido | 403 | 403 | ✅ |
| CP-06 | HU-05 | Negativo | Pasar de pendiente a entregado | 422 | 422 | ✅ |
| CP-06b | HU-05 | Positivo | aceptado → despachado → entregado | 200 en cada paso | OK | ✅ |
| CP-07 | HU-06 | Seguridad | Trazabilidad pública sin login | 200, sin emails, 6 tipos de evento, QR PNG | 7 eventos, QR `image/png` | ✅ |
| CP-08 | HU-07 | Integración | Clima de Sicaya | Datos de Open-Meteo + fila en `logs_integracion` | Sicaya 16.8 °C, mínima 7.4 °C, riesgo bajo; log OK | ✅ |
| CP-10 | HU-08 | Seguridad | Comprador pide `/admin/resumen` | 403 | 403 | ✅ |
| CP-12 | HU-04 | Positivo | Rechazar pedido de 50 kg | El stock vuelve al valor anterior | OK | ✅ |
| CP-13 | HU-10 | Cálculo | Simulador: Papa Yungay, Sicaya, 1000 kg, S/ 2.10 | 3 escenarios; neto directo = Q·Pd − flete (verificado a mano) | Sicaya→Lima 282.5 km (OSRM); equilibrio base S/ 2.43 | ✅ |
| CP-14 | HU-10 | Negativo | Simulador con cantidad −5 | 400 | 400 | ✅ |
| CP-15 | HU-08 | Analítica | Indicadores del admin | Tasas entre 0 y 100 %; cobertura ≥ 0 | Aceptación 92.5 %, respuesta 4.3 h, rotación 28.3 % | ✅ |
| CP-16 | HU-08 | Seguridad | CSV de ventas como admin y como comprador | 200 `text/csv` / 403 | 38 filas; comprador 403 | ✅ |
| CP-17 | RNF | Seguridad | 6 logins fallidos seguidos | 401 ×5 y luego 429 | 401,401,401,401,401,429 | ✅ |
| CP-18 | RNF | Seguridad | Cabeceras HTTP | `X-Frame-Options`, `nosniff`, sin `X-Powered-By` | OK | ✅ |
| CP-19 | RNF | Validación | Datos con formato inválido (nota numérica, cantidad infinita, nombre demasiado largo, estado inexistente) | 400 en todos, nunca 500 | OK | ✅ |

**Resultado: 20/20 aprobados.**

Además se probó a mano el **modo de despliegue en un solo servidor** (`SERVE_FRONTEND=true`, `NODE_ENV=production`, puerto 4100):
- `/` y `/t/<código>` devuelven la app.
- `/api/x` devuelve un 404 JSON.
- Los errores no incluyen el campo `debug`.

## 2. Pruebas manuales de interfaz (375 px, móvil)

| ID | Flujo | Resultado | Estado |
|----|-------|-----------|--------|
| UI-01 | Login como productor → inicio con indicadores y clima real de Sicaya (3793 m s. n. m.) | Correcto | ✅ |
| UI-02 | Mis lotes → Ver QR → modal con QR descargable | Correcto | ✅ |
| UI-03 | Página pública `/t/<código>` → origen, altitud, recorrido del lote | Correcto | ✅ |
| UI-04 | Comprador → Oferta → pedir 50 kg | Mensaje "Pedido #4 enviado"; stock 100 → 50 kg | ✅ |
| UI-05 | Barra de navegación inferior según el rol | Productor: Inicio, Mis lotes, Pedidos, Simulador, Precios (perfil en la cabecera) | ✅ |
| UI-06 | Simulador (móvil) → Calcular | Recomendación, distancias OSRM, barras por escenario, tabla y modelo | ✅ |
| UI-07 | Admin → Indicadores | 6 KPI, serie de 14 días, ventas por zona, precio contra referencia, cobertura con alerta < 7 días | ✅ |
| UI-08 | Botón A+ y aviso `/privacidad` | El texto se agranda y la preferencia se guarda; el aviso es público | ✅ |

## 3. Bugs encontrados

| ID | Caso | Descripción | Severidad | Corrección | Re-prueba |
|----|------|-------------|-----------|------------|-----------|
| BUG-01 | UI-03 | Las horas del historial salían 5 h atrasadas: MySQL devolvía TIMESTAMP en hora local y el driver lo leía como UTC | Media | Sesión MySQL en UTC (`backend/config/db.js`); fechas del seed en hora de Lima | ✅ |
| BUG-03 | UI-06 | El simulador mostraba "Sicaya → : 11.1 km": la distancia guardada en caché no incluía el nombre del destino. También salía "(+-16.53%)" con valores negativos | Baja | Destino incluido en la caché (`rutas.service.js`); signo y texto "ganas/pierdes" | ✅ |
| BUG-02 | CP-08 | El test fallaba si el clima venía de la caché (no hay llamada nueva → no hay log nuevo) | Baja (del test) | El test distingue respuesta en caché | ✅ |

## 4. Evidencia de integración de servicios

```sql
SELECT servicio, metodo, endpoint, codigo_http, duracion_ms, created_at
FROM logs_integracion ORDER BY id DESC LIMIT 10;
```

Ejemplo registrado: `open-meteo | GET | https://api.open-meteo.com/v1/forecast?latitude=-12.01520&longitude=-75.28010&... | 200 | 1030 ms`

También visible en el panel `/admin` (usuario `admin@demo.pe`).

## 5. No probado (y por qué)

- **Caída real de Open-Meteo (CP-09):** el código devuelve `{ disponible: false }` y la interfaz muestra un aviso, pero no se simuló sin red. Pendiente: desconectar la red y abrir el inicio del productor.
- **Escaneo del QR desde un celular físico:** requiere configurar `PUBLIC_APP_URL` con la IP de la PC.
