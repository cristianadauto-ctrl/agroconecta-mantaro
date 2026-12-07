import type { ReactNode } from 'react';
import type { Clima, EstadoLote, EstadoPedido } from '../types/agro';
import { compararConReferencia, formatFecha, formatSoles } from '../utils/format';

const ESTADO_ESTILO: Record<EstadoPedido | EstadoLote, string> = {
  pendiente: 'bg-amber-100 text-amber-800',
  aceptado: 'bg-sky-100 text-sky-800',
  despachado: 'bg-indigo-100 text-indigo-800',
  entregado: 'bg-emerald-100 text-emerald-800',
  rechazado: 'bg-red-100 text-red-700',
  cancelado: 'bg-slate-200 text-slate-600',
  activo: 'bg-emerald-100 text-emerald-800',
  pausado: 'bg-slate-200 text-slate-600',
  agotado: 'bg-red-100 text-red-700',
};

export function EstadoBadge({ estado }: { estado: EstadoPedido | EstadoLote }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${ESTADO_ESTILO[estado]}`}>{estado}</span>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white p-4 ${className}`}>{children}</div>;
}

/** Compara el precio del lote con el precio mayorista oficial (MIDAGRI-SISAP, GMML). */
export function PrecioReferencia({ precio, referencia }: { precio: string | number; referencia: string | number | null }) {
  const diff = compararConReferencia(precio, referencia);
  if (diff === null) return <p className="text-xs text-slate-400">Sin precio de referencia MIDAGRI</p>;
  const color = diff <= 0 ? 'text-emerald-700' : 'text-amber-700';
  return (
    <p className="text-xs text-slate-500">
      Ref. mayorista Lima (MIDAGRI): {formatSoles(referencia)}/kg ·{' '}
      <span className={`font-semibold ${color}`}>
        {diff > 0 ? '+' : ''}
        {diff.toFixed(0)}%
      </span>
    </p>
  );
}

const HELADA_ESTILO = {
  alto: 'border-red-300 bg-red-50 text-red-800',
  moderado: 'border-amber-300 bg-amber-50 text-amber-800',
  bajo: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

export function ClimaCard({ clima }: { clima: Clima | null }) {
  if (!clima) return <Card className="animate-pulse text-sm text-slate-400">Consultando clima…</Card>;
  if (!clima.disponible) {
    return (
      <Card className="text-sm text-slate-500">
        🌥 {clima.zona.nombre}: {clima.mensaje}
      </Card>
    );
  }
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm text-slate-500">
            Clima en {clima.zona.nombre} ({clima.zona.altitudM} m s. n. m.)
          </p>
          <p className="text-3xl font-bold">{Math.round(clima.actual.temperatura)} °C</p>
          <p className="text-xs text-slate-400">Humedad {clima.actual.humedad}%</p>
        </div>
        <div className={`rounded-xl border px-3 py-2 text-right text-xs ${HELADA_ESTILO[clima.alerta.helada.nivel]}`}>
          <p className="font-semibold">Mín. {clima.alerta.min} °C</p>
          <p>{clima.alerta.helada.mensaje}</p>
        </div>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        {clima.dias.map((d) => (
          <li key={d.fecha} className="rounded-lg bg-slate-50 p-2">
            <p className="font-medium text-slate-600">{formatFecha(d.fecha)}</p>
            <p>
              {Math.round(d.min)}° / {Math.round(d.max)}°
            </p>
            <p className="text-slate-400">💧 {d.lluviaMm} mm</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] text-slate-400">Fuente: {clima.fuente}</p>
    </Card>
  );
}

export function Select({
  label,
  value,
  onChange,
  children,
  name,
  required,
  defaultValue,
}: {
  label: string;
  value?: string | number;
  onChange?: (value: string) => void;
  children: ReactNode;
  name?: string;
  required?: boolean;
  defaultValue?: string | number;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <select
        name={name}
        required={required}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      >
        {children}
      </select>
    </label>
  );
}
