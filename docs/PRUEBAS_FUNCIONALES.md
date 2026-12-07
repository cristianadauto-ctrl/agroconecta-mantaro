# Pruebas funcionales documentadas

> Entregable específico del Track Intermedio. Responsable: rol de Pruebas.
> Cada caso nace de un criterio de aceptación de una historia de usuario.

**Entorno:** [SO, navegador, versión de Node/MySQL] · **Fecha:** [AAAA-MM-DD] · **Versión probada:** [commit / tag]

## 1. Casos de prueba

| ID | HU | Tipo | Precondición | Pasos | Resultado esperado | Resultado obtenido | Estado | Evidencia |
|----|----|------|--------------|-------|--------------------|--------------------|--------|-----------|
| CP-01 | HU-01 | Positivo | Login como productor | Crear lote papa 500 kg, S/ 1.20 | 201, lote visible con código de trazabilidad | | ⬜ | `evidencias/cp01.png` |
| CP-02 | HU-01 | Negativo | Login como productor | Crear lote con cantidad 0 | 400 con mensaje de validación | | ⬜ | |
| CP-03 | HU-03 | Positivo | Lote con 500 kg | Comprador pide 100 kg | Pedido pendiente; stock = 400 | | ⬜ | |
| CP-04 | HU-03 | Negativo | Lote con 400 kg | Comprador pide 900 kg | 422 stock insuficiente; stock sin cambios | | ⬜ | |
| CP-05 | HU-04 | Seguridad | Pedido de otro productor | Productor ajeno intenta aceptarlo | 403 | | ⬜ | |
| CP-06 | HU-05 | Negativo | Pedido pendiente | Pasar directo a "entregado" | 422 transición inválida | | ⬜ | |
| CP-07 | HU-06 | Positivo | Lote con eventos | Escanear QR con celular | Página pública con origen e historial, sin datos personales | | ⬜ | |
| CP-08 | HU-07 | Integración | Red disponible | Abrir panel del productor | Pronóstico de Open-Meteo + fila en `logs_integracion` | | ⬜ | |
| CP-09 | HU-07 | Resiliencia | Sin red | Abrir panel del productor | Aviso "clima no disponible", la app no se cae | | ⬜ | |
| CP-10 | HU-08 | Seguridad | Login como comprador | Abrir `/admin` | Redirige a `/no-autorizado` | | ⬜ | |
| CP-11 | — | Responsive | — | Recorrer flujo a 375 px de ancho | Sin desbordes; navegación inferior usable | | ⬜ | |

Estado: ✅ pasa · ❌ falla · ⬜ pendiente

## 2. Bugs encontrados

| ID | Caso | Descripción | Severidad | Responsable | Corregido en | Re-prueba |
|----|------|-------------|-----------|-------------|--------------|-----------|
| BUG-01 | | | Alta / Media / Baja | | #[PR] | ✅ / ❌ |

## 3. Evidencia de integración de servicios

Consulta usada (o captura de `/admin`):

```sql
SELECT servicio, metodo, endpoint, codigo_http, duracion_ms, created_at
FROM logs_integracion ORDER BY id DESC LIMIT 10;
```

| Servicio | Llamadas | Éxito | Tiempo medio (ms) | Captura |
|----------|----------|-------|-------------------|---------|
| open-meteo | | | | |

## 4. Resumen

- Casos ejecutados: __ / __ · Aprobados: __ · Fallidos: __
- No probado (y por qué): [...]
