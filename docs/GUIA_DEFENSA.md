# Guía para la defensa individual (Instrumento 4)

> El jurado hará como mínimo **5 preguntas** a cada integrante:
> 1. Su contribución.
> 2. El problema, las fuentes y los datos.
> 3. Una pregunta técnica sobre su función.
> 4. Riesgos, ética o innovación.
> 5. Reflexión sobre dificultades y mejoras.
>
> Una respuesta memorizada no basta: **cada respuesta debe señalar algo concreto del producto** (una pantalla, un archivo, un commit, una prueba).

## Cómo prepararse (cada integrante)

1. Abre y explica **un archivo que escribiste o revisaste** línea por línea.
2. Ten a mano **tu commit o PR** y la fila de [`BITACORA_IA.md`](../BITACORA_IA.md) donde declaras qué hiciste con IA y cómo lo verificaste.
3. Practica respondiendo en 60 segundos con la estructura **qué hice → por qué así → evidencia → qué mejoraría**.

## Preguntas probables por criterio y dónde está la evidencia

| Criterio de la ficha | Pregunta probable | Evidencia para responder |
|----------------------|-------------------|--------------------------|
| 1. Contribución (CG01) | ¿Qué hiciste tú exactamente? ¿Qué decisión tomaste? | `MATRIZ_APORTES.md`, `git log --author`, bitácora |
| 2. Problema y datos (CG02/CG05) | ¿De dónde salen los precios? ¿Por qué no son precios en chacra? | Boletín MIDAGRI-SISAP del 04/12/2026 (README §0.1); `/precios` muestra la fuente |
| | ¿Cómo sabes que Junín es relevante? | 552 de 2,095 t de papa al GMML el 04/12/2026 |
| 3. Técnico (CE01/CES01/CES02) | ¿Qué pasa si dos compradores piden el último stock a la vez? | `pedidos.service.js` (`FOR UPDATE` + `UPDATE` condicional), prueba CP-04b |
| | Explica la fórmula del simulador y el precio de equilibrio | `MODELO_CUANTITATIVO.md` §1; ejemplo resuelto |
| | ¿Cómo calculas los días de cobertura? | `indicadores.service.js`; disponible ÷ (kg en 14 días ÷ 14) |
| | ¿Por qué esta base de datos está normalizada? | `schema.sql`, `MODELO_CUANTITATIVO.md` §3 |
| 4. Infraestructura y gestión (CES03/CES04) | ¿Cómo lo desplegarías? ¿Qué pasa si se cae Open-Meteo? | `INFRAESTRUCTURA.md` §1 y §3 |
| | ¿Cómo evitas la fuerza bruta en el login? | `security.js`, prueba CP-17 (429 al sexto intento fallido) |
| | ¿Cuánto cuesta operar y cuál es el mayor riesgo? | `PROYECTO_TI.md` §3 y §6 |
| 5. Ética e innovación (CG04/CES05) | ¿Qué datos personales expones? ¿Perjudicas al acopiador? | `PROYECTO_TI.md` §4; la página QR sin email; `/privacidad` |
| | ¿Qué tiene de innovador frente a un grupo de WhatsApp? | `PROYECTO_TI.md` §5 |
| 6. Comunicación (CG03) | Cualquier pregunta | Responde con un dato y muestra la pantalla |

## Preguntas de reflexión (prepara tu respuesta real)

- ¿Qué fue lo más difícil? Por ejemplo: el desfase de 5 h en las fechas (BUG-01), por la zona horaria entre MySQL y el driver.
- ¿Qué harías con un mes más? Por ejemplo: importar el boletín MIDAGRI cada día de forma automática, backups, verificar la identidad del productor, pilotear con una asociación de Sicaya.
- ¿Qué parte generó la IA y cómo la verificaste? Responde con la bitácora y las pruebas que ejecutaste tú.
