import { createHttpClient } from '../utils/httpLogger.js';

/**
 * Integración con OSRM (Open Source Routing Machine, datos OpenStreetMap).
 * Servidor público de demostración: router.project-osrm.org — sin API key, uso razonable.
 * Toda llamada queda auditada en logs_integracion.
 */
const osrm = createHttpClient({ servicio: 'osrm', baseURL: 'https://router.project-osrm.org' });

/** Destinos comerciales de referencia (coordenadas: Open-Meteo Geocoding / GeoNames). */
export const DESTINOS = {
  huancayo: { nombre: 'Huancayo (mercado local)', latitud: -12.06866, longitud: -75.21027 },
  lima: { nombre: 'Lima — GMML (Santa Anita)', latitud: -12.04541, longitud: -76.95764 },
};

const cache = new Map(); // las distancias por carretera no cambian: caché sin vencimiento

/**
 * Distancia y duración por carretera entre una zona y un destino.
 * Si OSRM no responde se usa la distancia en línea recta × 1.4 (factor de sinuosidad
 * típico de carreteras de montaña) y se marca como estimada.
 */
export async function distancia(zona, destinoKey) {
  const destino = DESTINOS[destinoKey];
  const key = `${zona.id}:${destinoKey}`;
  if (cache.has(key)) return cache.get(key);

  let resultado;
  try {
    const coords = `${zona.longitud},${zona.latitud};${destino.longitud},${destino.latitud}`;
    const { data } = await osrm.get(`/route/v1/driving/${coords}`, { params: { overview: 'false' } });
    const ruta = data.routes?.[0];
    if (!ruta) throw new Error('OSRM sin ruta');
    resultado = {
      destino: destino.nombre,
      km: +(ruta.distance / 1000).toFixed(1),
      horas: +(ruta.duration / 3600).toFixed(1),
      fuente: 'OSRM (OpenStreetMap)',
      estimada: false,
    };
    cache.set(key, resultado);
  } catch {
    const km = haversineKm(zona.latitud, zona.longitud, destino.latitud, destino.longitud) * 1.4;
    resultado = {
      destino: destino.nombre,
      km: +km.toFixed(1),
      horas: +(km / 45).toFixed(1),
      fuente: 'Estimación (línea recta × 1.4)',
      estimada: true,
    };
  }
  return resultado;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const rad = (g) => (Number(g) * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}
