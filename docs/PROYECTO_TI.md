# Formulación del proyecto de TI (CES04N2 · CES05N2 · CG04N2)

## 1. Alineamiento: objetivos y beneficios

| Objetivo | Indicador (medible en `/admin`) | Meta piloto (3 meses) |
|----------|----------------------------------|-----------------------|
| Que el productor capture más valor | Ingreso neto frente al acopiador (simulador) | +30 % frente al acopiador |
| Que el comprador acceda a oferta trazable | % de pedidos con código QR | 100 % (por diseño) |
| Reducir el tiempo de comercialización | Tiempo de respuesta del productor | < 6 h |
| Mantener abastecida la oferta | Días de cobertura por producto | ≥ 7 días en los productos clave |
| Prevenir pérdidas por helada | Productores que consultan el pronóstico por semana | ≥ 60 % de los activos |

## 2. Alcance y entregables

- **Incluido (MVP, ya construido):**
  - Lotes con QR.
  - Pedidos con control de stock.
  - Trazabilidad pública.
  - Clima y heladas.
  - Precios MIDAGRI.
  - Simulador de canales.
  - Indicadores y reporte CSV.
  - Privacidad y accesibilidad básica.
- **Fuera de alcance:** pagos en línea, app nativa, logística con flota propia, actualización automática de los boletines MIDAGRI.
- **Requerimientos no funcionales:**

  | RNF | Cómo se cumple |
  |-----|----------------|
  | Usable en celular de gama baja | Diseño mobile-first; ~92 KB de JS comprimido (gzip) |
  | Disponible aunque falle un servicio externo | Ver INFRAESTRUCTURA §3 |
  | Seguro | Ver INFRAESTRUCTURA §4 |
  | Mantenible | Arquitectura en capas; ver CLAUDE.md |
  | Verificable | 19 pruebas automatizadas |

## 3. Recursos y costos estimados (piloto de 3 meses)

| Recurso | Estimación | Supuesto |
|---------|------------|----------|
| VPS con 2 vCPU y 4 GB (API + MySQL) | ~US$ 12–24 al mes | Precio de lista típico de proveedores cloud de entrada |
| Dominio `.pe` o `.com` | ~US$ 15–40 al año | — |
| APIs externas | US$ 0 | Open-Meteo y OSRM, uso no comercial moderado |
| Promotor de campo (capacitación a productores) | Medio tiempo | Socio local: municipalidad, ONG o asociación |
| Equipo de desarrollo | 5 estudiantes | Mantenimiento como proyecto de curso |

> Los costos son referenciales y hay que cotizarlos antes de implementar.

**Viabilidad:**
- **Técnica:** alta; el prototipo ya funciona.
- **Económica:** costo de infraestructura bajo (< S/ 100 al mes).
- **Operativa:** depende de la adopción. Hacen falta un aliado local y capacitación. Es el mayor riesgo.

## 4. Partes interesadas, riesgos éticos y medidas (CG04)

| Actor | Derechos / necesidades | Riesgo | Medida adoptada (verificable) |
|-------|------------------------|--------|-------------------------------|
| Productor | Privacidad, precio justo, información clara | Que se expongan sus datos; brecha digital | La página QR no muestra email; `/privacidad`; botón A+; textos sencillos |
| Productor mayor o con baja visión | Accesibilidad | No poder leer la app | Texto ampliable (A+); foco visible; botones grandes |
| Comprador | Producto verificable | Información de origen falsa | Historial inmutable de eventos con autor y fecha |
| Acopiador / intermediario | Sigue siendo un actor del mercado | Desplazamiento económico | La plataforma compara canales, no prohíbe ninguno: el productor decide con datos |
| Consumidor | Saber qué consume | — | QR público sin necesidad de cuenta |
| Comunidad / ambiente | — | Más fletes largos | El simulador muestra el costo del flete a Lima; favorece la venta local (menos km) |

**Alternativas comparadas:**
- **Grupo de WhatsApp:** no tiene stock, ni trazabilidad, ni datos.
- **Marketplace genérico:** no tiene precios MIDAGRI, ni clima, ni foco local.
- **AgroConecta:** tiene stock, trazabilidad, datos oficiales y decisiones cuantificadas.

## 5. Innovación e impacto (CES05)

- **Qué es nuevo:** una sola herramienta junta cuatro cosas que el pequeño productor del Mantaro hoy consulta por separado o no consulta:
  1. El precio oficial del mercado mayorista.
  2. El pronóstico de helada de su distrito.
  3. La distancia y el costo real de llegar a cada mercado.
  4. Una trazabilidad que puede mostrar al comprador.
- **Impacto:**
  - **Tecnológico:** integración de 2 APIs en tiempo real y de datos públicos.
  - **Organizacional:** los indicadores permiten gestionar el abastecimiento.
  - **Social:** el productor negocia con información (precio de equilibrio).
- **Cómo evaluar el impacto en un piloto:** registrar el precio que obtenía cada productor antes y después de usar la plataforma, más los indicadores del §1. Comparar con un grupo de productores que no use la plataforma.

## 6. Riesgos del proyecto y controles

| Riesgo | Probabilidad | Impacto | Control | Seguimiento |
|--------|--------------|---------|---------|-------------|
| Baja adopción por los productores | Alta | Alto | Aliado local; capacitación; interfaz simple | Usuarios activos por semana |
| Precios de referencia desactualizados | Media | Medio | Fecha visible; importar el boletín cada semana | Fecha del último precio |
| Caída de APIs externas | Media | Bajo | Caché y modo degradado | Tasa de éxito en `logs_integracion` |
| Suplantación o datos falsos | Baja | Alto | Registro con verificación (próxima versión); eventos auditables | Reportes de compradores |
| Pérdida de datos | Baja | Alto | Backups diarios (pendiente) | Prueba de restauración mensual |
