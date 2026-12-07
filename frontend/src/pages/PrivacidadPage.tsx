import { Link } from 'react-router-dom';

/** Aviso de privacidad en lenguaje sencillo (Ley N.° 29733, Protección de Datos Personales del Perú). */
export default function PrivacidadPage() {
  const secciones: [string, string][] = [
    ['¿Qué datos pedimos?', 'Solo tu nombre o razón social, un correo para iniciar sesión y una contraseña. No pedimos DNI, teléfono, ubicación de tu casa ni datos bancarios.'],
    ['¿Para qué los usamos?', 'Para identificarte en la plataforma y mostrar a tu contraparte quién publica o compra un lote. No vendemos ni compartimos tus datos con terceros.'],
    ['¿Qué ve el público?', 'La página que se abre con el código QR muestra el producto, el distrito de origen, la fecha de cosecha y el nombre del productor. Nunca muestra tu correo.'],
    ['¿Cómo los protegemos?', 'Tu contraseña se guarda cifrada (bcrypt), la sesión usa tokens que vencen y bloqueamos los intentos repetidos de inicio de sesión.'],
    ['Tus derechos', 'Puedes pedir acceder, corregir o eliminar tus datos (derechos ARCO) escribiendo al administrador de la plataforma.'],
    ['Servicios externos', 'Para el clima (Open-Meteo) y las distancias (OSRM) solo enviamos las coordenadas del distrito, nunca datos personales.'],
  ];
  return (
    <div className="min-h-dvh bg-slate-50 px-4 py-8">
      <article className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-2xl font-bold text-brand-700">Aviso de privacidad</h1>
        <p className="text-slate-600">AgroConecta Mantaro trata tus datos conforme a la Ley N.° 29733, Ley de Protección de Datos Personales del Perú.</p>
        {secciones.map(([titulo, texto]) => (
          <section key={titulo} className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold">{titulo}</h2>
            <p className="text-slate-600">{texto}</p>
          </section>
        ))}
        <Link to="/registro" className="inline-block text-brand-700 underline">
          Volver
        </Link>
      </article>
    </div>
  );
}
