# Modelo cuantitativo e indicadores (CE01N2 · CES02N2)

## 1. Simulador de canales de venta

**Pregunta de decisión:** *¿a qué precio mínimo le conviene al productor vender por AgroConecta en lugar de venderle al acopiador o llevar su carga a Lima?*

### Variables

| Símbolo | Significado | Origen |
|---------|-------------|--------|
| Q | Cantidad a vender (kg) | Productor |
| Pd | Precio de venta directa en AgroConecta (S/ por kg) | Productor |
| Pa | Precio que paga el acopiador en chacra (S/ por kg) | Productor, o estimado en 45 % del precio de Lima |
| PL | Precio mayorista en Lima (S/ por kg) | **MIDAGRI-SISAP**, boletín del 04/12/2026 |
| dH, dL | Distancia por carretera de la zona a Huancayo y a Lima (km) | **OSRM** (OpenStreetMap), en tiempo real |
| T | Tarifa de flete (S/ por t·km) | Supuesto editable: 0.50 |
| m | Merma en el viaje a Lima | Supuesto editable: 5 % |
| c | Comisión y estiba en el mercado mayorista | Supuesto editable: 8 % |

### Ecuaciones

- Acopiador: **IA = Q·Pa**
- AgroConecta: **ID = Q·Pd − (Q/1000)·T·dH**
- Lima: **IL = Q·(1−m)·PL·(1−c) − (Q/1000)·T·dL**
- Precio de equilibrio: **Pd\* = (max(IA, IL) + (Q/1000)·T·dH) / Q**

### Escenarios
Se construyen con datos reales del boletín, sin inventar variaciones:
- **Pesimista:** PL = mín(precio de hoy, promedio de 7 días).
- **Base:** PL = el promedio de ambos.
- **Optimista:** PL = máx(precio de hoy, promedio de 7 días).

### Ejemplo resuelto (verificado por la prueba CP-13)
Papa Yungay, Sicaya, Q = 1000 kg, Pd = S/ 2.10. Precio de Lima: hoy S/ 3.58, promedio de 7 días S/ 2.29. Distancias OSRM: dH = 11.1 km, dL = 282.5 km.

| Escenario | PL | Acopiador | AgroConecta | Lima | Mejor canal | Pd\* |
|-----------|----|-----------|-------------|------|-------------|------|
| Pesimista | 2.29 | 1,320.00 | **2,094.45** | 1,860.21 | AgroConecta | 1.87 |
| Base | 2.94 | 1,320.00 | 2,094.45 | **2,423.94** | Lima | 2.43 |
| Optimista | 3.58 | 1,320.00 | 2,094.45 | **2,987.67** | Lima | 2.99 |

**Decisión:** a S/ 2.10/kg, AgroConecta solo gana en el escenario pesimista. El sistema recomienda publicar a **S/ 2.43/kg o más**. Aun así, el comprador paga 32 % menos que en Lima (S/ 3.58), así que el precio sigue siendo competitivo.

**Limitaciones:**
- La tarifa de flete, la merma y la comisión son supuestos: hay que validarlos con transportistas.
- El modelo no incluye el tiempo del productor, el riesgo de no vender en Lima ni el costo financiero.

## 2. Indicadores de gestión (panel `/admin`)

| Indicador | Fórmula | Para qué decisión |
|-----------|---------|-------------------|
| Tasa de aceptación | pedidos aceptados / pedidos respondidos | Calidad de la oferta publicada |
| Tiempo de respuesta | promedio(primer evento aceptado o rechazado − creación del pedido) | Alertar a productores lentos |
| Tiempo de entrega | promedio(evento entregado − creación del pedido) | Planificar la logística |
| Rotación de inventario | kg vendidos / kg publicados | Detectar productos que no se venden |
| Demanda diaria | kg pedidos en 14 días / 14 | Estimar cuánto publicar |
| Días de cobertura | kg disponibles / demanda diaria | **Menos de 7 días: avisar a los productores para que publiquen más** |
| Diferencia contra la referencia | (precio pactado − precio MIDAGRI) / precio MIDAGRI | Mostrar el ahorro del comprador frente a Lima |
| Ticket promedio | monto vendido / pedidos válidos | Tamaño típico de compra |

## 3. Datos y optimización (CES02)

- **Normalización (3FN):**
  - Catálogos separados (`zonas`, `productos`, `precios_referencia`).
  - `pedido_detalle` resuelve la relación N:M entre pedidos y lotes.
- **Integridad:**
  - Claves foráneas.
  - `CHECK (disponible_kg <= cantidad_kg)`.
  - Códigos de trazabilidad con `UNIQUE`.
  - Estados del pedido restringidos con `ENUM`.
- **Concurrencia:**
  - `SELECT … FOR UPDATE` más `UPDATE … WHERE disponible_kg >= ?` dentro de una transacción.
  - Lo valida la prueba CP-04b: dos pedidos simultáneos y solo uno pasa.
- **Índices pensados para las consultas reales:**
  - `idx_lotes_catalogo (estado, producto_id, zona_id)`: filtro del catálogo.
  - `idx_pedidos_productor (productor_id, estado)`: bandeja del productor.
  - `idx_eventos_pedido (pedido_id, tipo)`: tiempos de respuesta y entrega.
  - `idx_eventos_lote (lote_id, created_at)`: historial del QR.
- **Vista `vw_ventas`:** concentra en un solo lugar la regla "venta válida = pedido no rechazado ni cancelado", y la usan los indicadores y el CSV.
- **Comprobación de índices en vivo:**
  ```sql
  EXPLAIN SELECT * FROM lotes WHERE estado='activo' AND producto_id=2 AND zona_id=4;
  ```
  Debe mostrar `key: idx_lotes_catalogo`.
