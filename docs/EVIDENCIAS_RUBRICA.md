# Evidencias por competencia — Rúbrica Track 2 (N2)

> Guía para el jurado y el equipo. Por cada competencia de la rúbrica se indica **dónde verlo en el producto** y **qué archivo lo respalda**.
> Usuarios demo: `productor@demo.pe`, `comprador@demo.pe`, `admin@demo.pe` (contraseña `Demo2026!`).

| Código | Competencia | Evidencia en el producto (demostrable) | Evidencia documental |
|--------|-------------|----------------------------------------|----------------------|
| **CG01N2** | Aprendizaje independiente | Historial de commits con hitos; bugs detectados y corregidos (BUG-01 a BUG-03) | [`PLAN_HACKATHON.md`](PLAN_HACKATHON.md), [`BITACORA_IA.md`](../BITACORA_IA.md), [`PRUEBAS_FUNCIONALES.md`](PRUEBAS_FUNCIONALES.md) §3 |
| **CG02N2** | Investigación universitaria | `/precios`: 17 precios oficiales con fuente; distritos con coordenadas reales | [`README.md`](../README.md) §0.1 (diagnóstico y fuentes); [`backend/database/data/`](../backend/database/data) (datos con su URL de origen) |
| **CG03N2** | Comunicación integral | Interfaz en español sencillo; recomendación del simulador en lenguaje natural | README (historias de usuario, endpoints, máquina de estados); [`GUIA_DEFENSA.md`](GUIA_DEFENSA.md) |
| **CG04N2** | Ciudadanía y desarrollo | Botón **A+** (texto grande); `/privacidad` (Ley 29733); consentimiento en el registro; la página QR no expone datos personales; usuarios demo ficticios | [`PROYECTO_TI.md`](PROYECTO_TI.md) §4 (actores, riesgos éticos, medidas) |
| **CG05N2** | Manejo de información | `/admin` → indicadores, gráficos y **reporte CSV**; trazabilidad por lote | [`backend/services/indicadores.service.js`](../backend/services/indicadores.service.js) |
| **CE01N2** | Matemática en la ingeniería | `/simulador`: modelo de ingreso neto por canal, 3 escenarios, **precio de equilibrio**; `/admin`: demanda diaria, días de cobertura, rotación, tasa de aceptación | [`MODELO_CUANTITATIVO.md`](MODELO_CUANTITATIVO.md) |
| **CES01N2** | Desarrollo de software | Prototipo web funcional por rol; 19 pruebas automatizadas aprobadas | README §0.4 (requerimientos funcionales) y [`PROYECTO_TI.md`](PROYECTO_TI.md) §2 (no funcionales); [`backend/scripts/test-api.js`](../backend/scripts/test-api.js) |
| **CES02N2** | Gestión de datos y analítica | Modelo relacional normalizado con FK, CHECK e índices; vista `vw_ventas`; consultas analíticas; transacciones con bloqueo de fila | [`schema.sql`](../backend/database/schema.sql), [`MODELO_CUANTITATIVO.md`](MODELO_CUANTITATIVO.md) §3 |
| **CES03N2** | Infraestructura y redes | `/api/health`; despliegue en un solo servidor (`SERVE_FRONTEND`); cabeceras de seguridad; bloqueo tras 5 intentos fallidos; CORS restringido | [`INFRAESTRUCTURA.md`](INFRAESTRUCTURA.md) |
| **CES04N2** | Gestión y gobierno de TI | Panel con indicadores de seguimiento (KPI) | [`PROYECTO_TI.md`](PROYECTO_TI.md) (alcance, recursos, costos, viabilidad, riesgos y controles) |
| **CES05N2** | Investigación e innovación | Integra **datos oficiales MIDAGRI + clima + rutas + trazabilidad QR** en una sola herramienta para el pequeño productor | [`PROYECTO_TI.md`](PROYECTO_TI.md) §5 (innovación e impacto) |

## Recorrido sugerido para la demo (6 min)

1. **Problema** (45 s): README §0.1. Junín aportó 552 t de 2,095 t de papa al GMML el 04/12/2026.
2. **Productor** (`productor@demo.pe`):
   - Inicio con el clima real de Sicaya y la alerta de helada.
   - Mis lotes → publicar un lote (aparece la referencia MIDAGRI) → ver el QR.
3. **Simulador:**
   - Papa Yungay, Sicaya, 1000 kg, S/ 2.10.
   - Se ven los 3 canales en 3 escenarios.
   - Se explica el precio de equilibrio.
4. **Comprador** (`comprador@demo.pe`): Oferta → pedir 50 kg → el stock baja.
5. **Productor:** acepta el pedido y lo despacha. **Comprador:** confirma la recepción.
6. **QR / trazabilidad:** abrir `/t/<código>` en el celular → recorrido completo del lote.
7. **Admin** (`admin@demo.pe`):
   - Indicadores y CSV.
   - Pestaña "Integraciones": log de Open-Meteo y OSRM.
8. **Pruebas:** ejecutar `npm run test:api` en vivo → 19/19.
