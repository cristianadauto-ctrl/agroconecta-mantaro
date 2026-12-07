import { query } from '../config/db.js';
import { createHttpClient } from '../utils/httpLogger.js';
import { AppError } from '../utils/AppError.js';

/**
 * Integración con Open-Meteo (https://open-meteo.com) — gratuita, sin API key.
 * Toda llamada pasa por httpLogger → queda en logs_integracion.
 */
const openMeteo = createHttpClient({ servicio: 'open-meteo', baseURL: 'https://api.open-meteo.com/v1' });

const CACHE_TTL_MS = 30 * 60 * 1000; // el pronóstico no cambia minuto a minuto
const cache = new Map();

/** Umbrales agrometeorológicos usados para la alerta (referencia SENAMHI: helada meteorológica ≤ 0 °C). */
function nivelHelada(tempMin) {
  if (tempMin <= 0) return { nivel: 'alto', mensaje: 'Helada probable: protege cultivos y cosecha expuesta' };
  if (tempMin <= 3) return { nivel: 'moderado', mensaje: 'Riesgo de helada en zonas altas' };
  return { nivel: 'bajo', mensaje: 'Sin riesgo de helada' };
}

export async function getPronosticoZona(zonaId) {
  const [zona] = await query('SELECT id, nombre, provincia, latitud, longitud, altitud_m FROM zonas WHERE id = ?', [zonaId]);
  if (!zona) throw AppError.notFound('Zona no encontrada');

  const cached = cache.get(zona.id);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return { ...cached.data, cache: true };

  try {
    const { data } = await openMeteo.get('/forecast', {
      params: {
        latitude: zona.latitud,
        longitude: zona.longitud,
        current: 'temperature_2m,relative_humidity_2m,precipitation',
        daily: 'temperature_2m_min,temperature_2m_max,precipitation_sum',
        timezone: 'America/Lima',
        forecast_days: 3,
      },
    });

    const dias = data.daily.time.map((fecha, i) => {
      const min = data.daily.temperature_2m_min[i];
      return {
        fecha,
        min,
        max: data.daily.temperature_2m_max[i],
        lluviaMm: data.daily.precipitation_sum[i],
        helada: nivelHelada(min),
      };
    });

    const resultado = {
      disponible: true,
      zona: { id: zona.id, nombre: zona.nombre, provincia: zona.provincia, altitudM: zona.altitud_m },
      actual: {
        temperatura: data.current.temperature_2m,
        humedad: data.current.relative_humidity_2m,
        lluviaMm: data.current.precipitation,
        hora: data.current.time,
      },
      dias,
      alerta: dias.reduce((peor, d) => (d.min < peor.min ? d : peor), dias[0]),
      fuente: 'Open-Meteo (open-meteo.com), modelo de pronóstico global',
      cache: false,
    };
    cache.set(zona.id, { at: Date.now(), data: resultado });
    return resultado;
  } catch (err) {
    // La app sigue funcionando sin clima: el frontend muestra un aviso.
    return {
      disponible: false,
      zona: { id: zona.id, nombre: zona.nombre, provincia: zona.provincia },
      mensaje: 'Pronóstico no disponible en este momento',
      detalle: err.response?.status ? `HTTP ${err.response.status}` : err.code ?? 'error de red',
    };
  }
}
