import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { agroApi } from '../api/agro';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import type { Clima } from '../types/agro';
import { Card, ClimaCard, Select } from '../components/agro';
import { formatKg, formatSoles } from '../utils/format';

export default function HomePage() {
  const { user } = useAuth();
  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Hola, {user?.nombre}</h1>
        <p className="text-sm text-slate-500">
          {user?.rol === 'productor' && 'Publica tu cosecha, recibe pedidos y protege tu cultivo con el pronóstico de tu zona.'}
          {user?.rol === 'comprador' && 'Compra directo a productores del Valle del Mantaro, con origen verificable.'}
          {user?.rol === 'admin' && 'Supervisión de la plataforma.'}
        </p>
      </div>
      {user?.rol === 'productor' && <InicioProductor />}
      {user?.rol === 'comprador' && <InicioComprador />}
      {user?.rol === 'admin' && (
        <Link to="/admin" className="block rounded-xl bg-brand-600 px-4 py-3 text-center font-medium text-white">
          Ir al panel de administración
        </Link>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </Card>
  );
}

function InicioProductor() {
  const lotes = useAsync(agroApi.misLotes);
  const pedidos = useAsync(agroApi.pedidos);
  const zonas = useAsync(agroApi.zonas);
  const [zonaId, setZonaId] = useState<number | null>(null);
  const [clima, setClima] = useState<Clima | null>(null);

  // Zona por defecto: la del lote más reciente del productor.
  useEffect(() => {
    if (zonaId === null && lotes.data) setZonaId(lotes.data[0]?.zona_id ?? zonas.data?.[0]?.id ?? null);
  }, [lotes.data, zonas.data, zonaId]);

  useEffect(() => {
    if (zonaId === null) return;
    setClima(null);
    agroApi.clima(zonaId).then(setClima).catch(() => setClima({ disponible: false, zona: { id: zonaId, nombre: '' }, mensaje: 'Error al consultar el clima' }));
  }, [zonaId]);

  const pendientes = pedidos.data?.filter((p) => p.estado === 'pendiente').length ?? 0;
  const activos = lotes.data?.filter((l) => l.estado === 'activo') ?? [];
  const kg = activos.reduce((acc, l) => acc + Number(l.disponible_kg), 0);
  const ventas = pedidos.data
    ?.filter((p) => ['aceptado', 'despachado', 'entregado'].includes(p.estado))
    .reduce((acc, p) => acc + Number(p.total), 0);

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Pedidos por atender" value={pendientes} />
        <Stat label="En oferta" value={formatKg(kg)} />
        <Stat label="Ventas confirmadas" value={formatSoles(ventas ?? 0)} />
      </div>
      {pendientes > 0 && (
        <Link to="/pedidos" className="block rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          Tienes {pendientes} pedido(s) esperando respuesta →
        </Link>
      )}
      <div className="space-y-2">
        <Select label="Pronóstico para la zona" value={zonaId ?? ''} onChange={(v) => setZonaId(Number(v))}>
          {zonas.data?.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre} ({z.provincia})
            </option>
          ))}
        </Select>
        <ClimaCard clima={clima} />
      </div>
      <Link to="/mis-lotes" className="block rounded-xl bg-brand-600 px-4 py-3 text-center font-medium text-white">
        Publicar o gestionar mis lotes
      </Link>
      <Link to="/simulador" className="block rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-medium">
        🧮 ¿Dónde me conviene vender? Usa el simulador
      </Link>
    </>
  );
}

function InicioComprador() {
  const pedidos = useAsync(agroApi.pedidos);
  const lotes = useAsync(() => agroApi.lotes({}));
  const enCamino = pedidos.data?.filter((p) => p.estado === 'despachado').length ?? 0;
  const abiertos = pedidos.data?.filter((p) => ['pendiente', 'aceptado', 'despachado'].includes(p.estado)).length ?? 0;

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Lotes disponibles" value={lotes.data?.length ?? '…'} />
        <Stat label="Pedidos abiertos" value={abiertos} />
        <Stat label="En camino" value={enCamino} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/catalogo" className="rounded-xl bg-brand-600 px-4 py-3 text-center font-medium text-white">
          Ver oferta del valle
        </Link>
        <Link to="/precios" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-medium">
          Precios de referencia MIDAGRI
        </Link>
      </div>
    </>
  );
}
