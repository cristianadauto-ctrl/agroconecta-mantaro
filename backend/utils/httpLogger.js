import axios from 'axios';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

/**
 * Cliente HTTP para APIs EXTERNAS con auditoría automática.
 *
 * Cada petición saliente queda registrada en la tabla `logs_integracion`
 * (método, endpoint, código HTTP, duración y resumen de respuesta).
 * El registro es "fire-and-forget": si falla la escritura del log,
 * la petición original NO se ve afectada.
 *
 * Uso:
 *   import { createHttpClient } from '../utils/httpLogger.js';
 *   const clima = createHttpClient({ baseURL: 'https://api.ejemplo.com', servicio: 'clima' });
 *   const { data } = await clima.get('/v1/actual', { params: { ciudad: 'Huancayo' } });
 */

/** Parámetros de query que nunca deben guardarse en claro. */
const SENSITIVE_PARAMS = ['key', 'apikey', 'api_key', 'token', 'access_token', 'secret', 'password', 'appid'];

function redactUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    for (const name of [...url.searchParams.keys()]) {
      if (SENSITIVE_PARAMS.includes(name.toLowerCase())) url.searchParams.set(name, '***');
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/** Construye la URL completa (baseURL + url + params) ya redactada. */
function buildEndpoint(config) {
  const full = axios.getUri(config);
  return redactUrl(full).slice(0, 1000);
}

/** Convierte cualquier cuerpo de respuesta en un texto corto para el log. */
function summarize(data) {
  if (data === undefined || data === null || data === '') return null;
  let text;
  if (typeof data === 'string') text = data;
  else if (Buffer.isBuffer(data)) text = `<binario ${data.length} bytes>`;
  else {
    try {
      text = JSON.stringify(data);
    } catch {
      text = String(data);
    }
  }
  const max = env.logResponseMaxLength;
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

async function saveLog(entry) {
  try {
    await query(
      `INSERT INTO logs_integracion
        (servicio, metodo, endpoint, codigo_http, exito, duracion_ms, resumen_respuesta, mensaje_error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.servicio,
        entry.metodo,
        entry.endpoint,
        entry.codigoHttp,
        entry.exito ? 1 : 0,
        entry.duracionMs,
        entry.resumen,
        entry.mensajeError,
      ],
    );
  } catch (err) {
    // Nunca romper el flujo principal por un fallo de auditoría.
    console.warn(`[httpLogger] No se pudo registrar el log (${err.code ?? err.message})`);
  }
}

function buildEntry(config, { status = null, data, error } = {}) {
  const started = config?.metadata?.startedAt ?? Date.now();
  return {
    servicio: config?.metadata?.servicio ?? 'externo',
    metodo: (config?.method ?? 'get').toUpperCase(),
    endpoint: config ? buildEndpoint(config) : 'desconocido',
    codigoHttp: status,
    exito: status !== null && status >= 200 && status < 400,
    duracionMs: Date.now() - started,
    resumen: summarize(data),
    mensajeError: error ? String(error.code ?? error.message).slice(0, 255) : null,
  };
}

/**
 * Crea una instancia axios con interceptores de auditoría.
 * @param {object} options
 * @param {string} [options.servicio] Nombre lógico de la integración (aparece en el log)
 * @param {string} [options.baseURL]
 * @param {object} [options.headers]
 * @param {number} [options.timeout]
 */
export function createHttpClient({ servicio = 'externo', ...axiosConfig } = {}) {
  const client = axios.create({
    timeout: env.externalApiTimeoutMs,
    ...axiosConfig,
  });

  client.interceptors.request.use((config) => {
    config.metadata = { startedAt: Date.now(), servicio };
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      void saveLog(buildEntry(response.config, { status: response.status, data: response.data }));
      return response;
    },
    (error) => {
      // error.response existe si la API respondió con 4xx/5xx; si no, fue timeout/red.
      void saveLog(
        buildEntry(error.config, {
          status: error.response?.status ?? null,
          data: error.response?.data,
          error,
        }),
      );
      return Promise.reject(error);
    },
  );

  return client;
}

/** Cliente genérico sin baseURL, para llamadas puntuales. */
export const httpClient = createHttpClient();
