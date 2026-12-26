/**
 * Pruebas funcionales automatizadas de la API (casos CP-xx de docs/PRUEBAS_FUNCIONALES.md).
 * Requiere: backend corriendo y base sembrada (npm run db:reset).
 * Uso: npm run test:api            (API en http://localhost:4000)
 *      API_URL=http://host:4000/api npm run test:api
 */
const API = process.env.API_URL ?? 'http://localhost:4000/api';
const PASSWORD = 'Demo2026!';
const resultados = [];

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  return { status: res.status, json };
}

async function caso(id, descripcion, fn) {
  try {
    const detalle = await fn();
    resultados.push({ id, descripcion, estado: '✅ pasa', detalle: detalle ?? '' });
  } catch (err) {
    resultados.push({ id, descripcion, estado: '❌ falla', detalle: err.message });
  }
}

function esperar(cond, mensaje) {
  if (!cond) throw new Error(mensaje);
}

const login = async (email) => (await call('POST', '/auth/login', { body: { email, password: PASSWORD } })).json.data.token;

async function main() {
  const productor = await login('productor@demo.pe');
  const otroProductor = await login('productora@demo.pe');
  const comprador = await login('comprador@demo.pe');
  const restaurante = await login('restaurante@demo.pe');
  const admin = await login('admin@demo.pe');

  const productos = (await call('GET', '/productos', { token: productor })).json.data;
  const zonas = (await call('GET', '/zonas', { token: productor })).json.data;
  const papa = productos.find((p) => p.nombre === 'Papa Yungay');
  const sicaya = zonas.find((z) => z.nombre === 'Sicaya');
  let lote;
  let pedido;

  await caso('CP-01', 'Productor crea lote válido', async () => {
    const r = await call('POST', '/lotes', {
      token: productor,
      body: { productoId: papa.id, zonaId: sicaya.id, cantidadKg: 500, precioKg: 2.2, fechaCosecha: new Date().toISOString().slice(0, 10) },
    });
    esperar(r.status === 201, `status ${r.status}`);
    lote = r.json.data;
    esperar(/^[A-Z0-9]{10}$/.test(lote.codigo_trazabilidad), 'código de trazabilidad inválido');
    return `lote ${lote.id}, código ${lote.codigo_trazabilidad}, ref MIDAGRI S/ ${lote.ref_precio_kg}/kg`;
  });

  await caso('CP-02', 'Lote con cantidad 0 es rechazado', async () => {
    const r = await call('POST', '/lotes', {
      token: productor,
      body: { productoId: papa.id, zonaId: sicaya.id, cantidadKg: 0, precioKg: 2, fechaCosecha: '2026-12-01' },
    });
    esperar(r.status === 400, `status ${r.status}`);
    return r.json.error.message;
  });

  await caso('CP-02b', 'Comprador no puede crear lotes', async () => {
    const r = await call('POST', '/lotes', {
      token: comprador,
      body: { productoId: papa.id, zonaId: sicaya.id, cantidadKg: 10, precioKg: 2, fechaCosecha: '2026-12-01' },
    });
    esperar(r.status === 403, `status ${r.status}`);
  });

  await caso('CP-03', 'Comprador pide 100 kg y el stock baja a 400', async () => {
    const r = await call('POST', '/pedidos', { token: comprador, body: { items: [{ loteId: lote.id, cantidadKg: 100 }] } });
    esperar(r.status === 201, `status ${r.status} ${JSON.stringify(r.json?.error)}`);
    pedido = r.json.data;
    const l = (await call('GET', `/lotes/${lote.id}`, { token: comprador })).json.data;
    esperar(Number(l.disponible_kg) === 400, `disponible ${l.disponible_kg}`);
    return `pedido #${pedido.id}, total S/ ${pedido.total}`;
  });

  await caso('CP-04', 'Pedido mayor al stock devuelve 422 y no altera stock', async () => {
    const r = await call('POST', '/pedidos', { token: comprador, body: { items: [{ loteId: lote.id, cantidadKg: 900 }] } });
    esperar(r.status === 422, `status ${r.status}`);
    const l = (await call('GET', `/lotes/${lote.id}`, { token: comprador })).json.data;
    esperar(Number(l.disponible_kg) === 400, `disponible ${l.disponible_kg}`);
    return r.json.error.message;
  });

  await caso('CP-04b', 'Concurrencia: 2 pedidos de 300 kg simultáneos sobre 400 kg → solo 1 pasa', async () => {
    const [a, b] = await Promise.all([
      call('POST', '/pedidos', { token: comprador, body: { items: [{ loteId: lote.id, cantidadKg: 300 }] } }),
      call('POST', '/pedidos', { token: restaurante, body: { items: [{ loteId: lote.id, cantidadKg: 300 }] } }),
    ]);
    const estados = [a.status, b.status].sort();
    esperar(estados[0] === 201 && estados[1] === 422, `estados ${estados}`);
    const l = (await call('GET', `/lotes/${lote.id}`, { token: comprador })).json.data;
    esperar(Number(l.disponible_kg) === 100, `disponible ${l.disponible_kg}`);
    return 'sin sobreventa: stock final 100 kg';
  });

  await caso('CP-05', 'Otro productor no puede aceptar el pedido', async () => {
    const r = await call('PATCH', `/pedidos/${pedido.id}/estado`, { token: otroProductor, body: { estado: 'aceptado' } });
    esperar(r.status === 403, `status ${r.status}`);
  });

  await caso('CP-06', 'Transición inválida pendiente → entregado devuelve 422', async () => {
    const r = await call('PATCH', `/pedidos/${pedido.id}/estado`, { token: comprador, body: { estado: 'entregado' } });
    esperar(r.status === 422, `status ${r.status}`);
  });

  await caso('CP-06b', 'Flujo completo: aceptado → despachado → entregado', async () => {
    for (const [token, estado] of [[productor, 'aceptado'], [productor, 'despachado'], [comprador, 'entregado']]) {
      const r = await call('PATCH', `/pedidos/${pedido.id}/estado`, { token, body: { estado } });
      esperar(r.status === 200 && r.json.data.estado === estado, `${estado}: status ${r.status}`);
    }
  });

  await caso('CP-07', 'Trazabilidad pública sin login, sin datos personales', async () => {
    const r = await call('GET', `/trazabilidad/${lote.codigo_trazabilidad}`);
    esperar(r.status === 200, `status ${r.status}`);
    const texto = JSON.stringify(r.json.data);
    esperar(!texto.includes('@'), 'expone un email');
    const tipos = r.json.data.eventos.map((e) => e.tipo);
    esperar(['cosecha', 'publicado', 'pedido', 'aceptado', 'despachado', 'entregado'].every((t) => tipos.includes(t)), `eventos ${tipos}`);
    const qr = await fetch(`${API}/trazabilidad/${lote.codigo_trazabilidad}/qr`);
    esperar(qr.headers.get('content-type') === 'image/png', 'QR no es PNG');
    return `${tipos.length} eventos; QR PNG OK`;
  });

  await caso('CP-08', 'Clima de la zona desde Open-Meteo + registro en logs_integracion', async () => {
    const r = await call('GET', `/clima/${sicaya.id}`, { token: productor });
    esperar(r.status === 200 && r.json.data.disponible, `clima no disponible: ${r.json?.data?.detalle}`);
    const d = r.json.data;
    // Si vino de la caché (30 min) no hubo llamada externa nueva, así que no hay log nuevo que verificar.
    if (!d.cache) {
      await new Promise((ok) => setTimeout(ok, 500)); // httpLogger escribe el log en segundo plano
      const logs = (await call('GET', '/logs-integracion?limit=5', { token: admin })).json.data;
      esperar(logs.some((l) => l.servicio === 'open-meteo'), 'sin log de open-meteo');
    }
    return `Sicaya ahora ${d.actual.temperatura} °C; mín. ${d.alerta.min} °C (${d.alerta.helada.nivel})${d.cache ? ' [caché]' : ' [log OK]'}`;
  });

  await caso('CP-10', 'Comprador no accede al resumen de admin', async () => {
    const r = await call('GET', '/admin/resumen', { token: comprador });
    esperar(r.status === 403, `status ${r.status}`);
  });

  await caso('CP-12', 'Rechazar un pedido devuelve el stock', async () => {
    const antes = Number((await call('GET', `/lotes/${lote.id}`, { token: comprador })).json.data.disponible_kg);
    const p = (await call('POST', '/pedidos', { token: restaurante, body: { items: [{ loteId: lote.id, cantidadKg: 50 }] } })).json.data;
    await call('PATCH', `/pedidos/${p.id}/estado`, { token: productor, body: { estado: 'rechazado' } });
    const despues = Number((await call('GET', `/lotes/${lote.id}`, { token: comprador })).json.data.disponible_kg);
    esperar(antes === despues, `antes ${antes}, después ${despues}`);
  });

  await caso('CP-13', 'Simulador: modelo de canales con OSRM y escenarios MIDAGRI', async () => {
    const r = await call('POST', '/simulador', {
      token: productor,
      body: { productoId: papa.id, zonaId: sicaya.id, cantidadKg: 1000, precioDirecto: 2.1 },
    });
    esperar(r.status === 200, `status ${r.status}`);
    const d = r.json.data;
    esperar(d.escenarios.length === 3, 'faltan escenarios');
    const base = d.escenarios.find((e) => e.escenario === 'base');
    const directo = base.canales.find((c) => c.canal === 'agroconecta');
    // Verificación manual de la fórmula: ID = Q·Pd − (Q/1000)·T·dH
    const esperado = 1000 * 2.1 - 1 * d.supuestos.tarifaTonKm * d.rutas.huancayo.km;
    esperar(Math.abs(directo.neto - esperado) < 0.01, `neto ${directo.neto} ≠ ${esperado}`);
    return `Sicaya→Lima ${d.rutas.lima.km} km (${d.rutas.lima.fuente}); equilibrio base S/ ${base.precioEquilibrioDirecto}`;
  });

  await caso('CP-14', 'Simulador rechaza cantidad inválida', async () => {
    const r = await call('POST', '/simulador', { token: productor, body: { productoId: papa.id, zonaId: sicaya.id, cantidadKg: -5, precioDirecto: 2 } });
    esperar(r.status === 400, `status ${r.status}`);
  });

  await caso('CP-15', 'Indicadores del admin coherentes', async () => {
    const r = await call('GET', '/admin/indicadores', { token: admin });
    esperar(r.status === 200, `status ${r.status}`);
    const { kpi, cobertura } = r.json.data;
    esperar(kpi.tasaAceptacionPct >= 0 && kpi.tasaAceptacionPct <= 100, 'tasa fuera de rango');
    esperar(kpi.rotacionInventarioPct >= 0 && kpi.rotacionInventarioPct <= 100, 'rotación fuera de rango');
    esperar(cobertura.every((c) => c.dias_cobertura === null || Number(c.dias_cobertura) >= 0), 'cobertura negativa');
    return `aceptación ${kpi.tasaAceptacionPct}%, respuesta ${kpi.horasRespuesta} h, rotación ${kpi.rotacionInventarioPct}%`;
  });

  await caso('CP-16', 'Reporte CSV solo para admin', async () => {
    const ok = await fetch(`${API}/admin/reportes/ventas.csv`, { headers: { Authorization: `Bearer ${admin}` } });
    esperar(ok.status === 200 && ok.headers.get('content-type').includes('text/csv'), `admin ${ok.status}`);
    const lineas = (await ok.text()).trim().split('\n');
    const no = await fetch(`${API}/admin/reportes/ventas.csv`, { headers: { Authorization: `Bearer ${comprador}` } });
    esperar(no.status === 403, `comprador ${no.status}`);
    return `${lineas.length - 1} filas de ventas`;
  });

  await caso('CP-17', 'Bloqueo tras 5 intentos fallidos de login (fuerza bruta)', async () => {
    const email = `atacante${Date.now()}@demo.pe`;
    const estados = [];
    for (let i = 0; i < 6; i++) estados.push((await call('POST', '/auth/login', { body: { email, password: 'incorrecta' } })).status);
    esperar(estados.slice(0, 5).every((s) => s === 401) && estados[5] === 429, `estados ${estados}`);
    return estados.join(',');
  });

  await caso('CP-18', 'Cabeceras de seguridad presentes', async () => {
    const res = await fetch(`${API}/health`);
    esperar(res.headers.get('x-frame-options') === 'DENY', 'falta X-Frame-Options');
    esperar(res.headers.get('x-content-type-options') === 'nosniff', 'falta nosniff');
    esperar(!res.headers.get('x-powered-by'), 'expone X-Powered-By');
  });

  await caso('CP-19', 'Datos con formato inválido devuelven 400, nunca 500', async () => {
    const item = { loteId: 1, cantidadKg: 1 };
    const pedidosInvalidos = [
      { items: [item], nota: 123 },
      { items: [item], nota: 'x'.repeat(256) },
      { items: [{ ...item, cantidadKg: 'Infinity' }] },
      { items: [{ ...item, cantidadKg: 0.001 }] },
      { items: [item, null] },
    ];
    const estados = [];
    for (const body of pedidosInvalidos) estados.push((await call('POST', '/pedidos', { token: comprador, body })).status);
    estados.push((await call('PATCH', '/pedidos/1/estado', { token: comprador, body: { estado: 'constructor' } })).status);
    const registro = { nombre: 'x'.repeat(500), email: `largo${Date.now()}@demo.pe`, password: 'Demo2026!' };
    estados.push((await call('POST', '/auth/register', { body: registro })).status);
    esperar(estados.every((s) => s === 400), `estados ${estados}`);
    return estados.join(',');
  });

  console.table(resultados);
  const fallidos = resultados.filter((r) => r.estado.includes('falla')).length;
  console.log(`\n${resultados.length - fallidos}/${resultados.length} casos aprobados`);
  if (fallidos > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('✖ No se pudieron ejecutar las pruebas:', err.message);
  process.exitCode = 1;
});
