import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Clock3, History, Package, RefreshCw, ShoppingBag } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
function money(value) { return `S/ ${Number(value || 0).toFixed(2)}`; }
function dateTime(value) {
  if (!value) return 'Fecha no disponible';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima'
  }).format(parsed);
}

export default function ProductSalesHistory({ product, onClose }) {
  const [month, setMonth] = useState(currentMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminApi.get(`/admin/inventory/product-sales/${product.id}`, { params: { month } })
      .then(response => { if (active) setData(response.data); })
      .catch(() => { if (active) setError('No se pudo cargar el historial de este producto.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [product.id, month]);

  const movements = data?.movements || [];
  const totals = useMemo(() => ({
    units: movements.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    transactions: movements.length
  }), [movements]);

  return <div className="fixed inset-0 z-[120] overflow-y-auto bg-slate-950/65 p-3 backdrop-blur-[2px] sm:p-6" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="product-history-title" className="mx-auto my-4 w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:my-8">
      <header className="flex flex-col gap-4 bg-[#132B43] px-5 py-5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="flex items-center gap-4">
          <button type="button" onClick={onClose} aria-label="Volver al inventario" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/20 text-white transition hover:bg-white/10"><ArrowLeft size={19}/></button>
          <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-[.18em] text-orange-300">Inventario · Trazabilidad</p><h2 id="product-history-title" className="mt-1 truncate text-xl font-bold sm:text-2xl">Historial de {product.name}</h2><p className="mt-1 text-xs text-slate-300">SKU: {product.sku || 'Sin SKU'} · Stock actual: {product.stock} unidades</p></div>
        </div>
        <label className="flex items-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white sm:self-auto"><CalendarDays size={16} className="text-orange-300"/><span className="sr-only">Mes del historial</span><input type="month" value={month} onChange={event => setMonth(event.target.value)} className="min-w-0 bg-transparent text-white outline-none [color-scheme:dark]"/></label>
      </header>

      <div className="p-5 sm:p-7">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"><span className="grid h-10 w-10 place-items-center rounded-lg bg-orange-100 text-orange-700"><ShoppingBag size={19}/></span><div><p className="text-xs text-slate-500">Ventas registradas en el mes</p><p className="text-2xl font-bold text-slate-900">{loading ? '—' : totals.transactions}</p></div></div>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"><span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-100 text-blue-700"><Package size={19}/></span><div><p className="text-xs text-slate-500">Unidades vendidas</p><p className="text-2xl font-bold text-slate-900">{loading ? '—' : totals.units}</p></div></div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3"><div><h3 className="font-bold text-slate-900">Movimientos de salida por venta</h3><p className="mt-1 text-xs text-slate-500">Cada registro muestra cuánto stock había antes y después de vender.</p></div><History size={20} className="text-orange-600"/></div>
        {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {loading ? <div className="grid min-h-48 place-items-center text-sm text-slate-500"><span className="inline-flex items-center gap-2"><RefreshCw size={16} className="animate-spin"/> Cargando historial…</span></div> : !error && movements.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center"><History size={34} className="mx-auto text-slate-300"/><p className="mt-3 font-semibold text-slate-700">No hay ventas registradas en este mes</p><p className="mt-1 text-sm text-slate-500">Prueba con otro mes o revisa más adelante cuando se registren ventas confirmadas.</p></div> : !error && <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Fecha y hora</th><th className="px-4 py-3">Operación</th><th className="px-4 py-3 text-right">Salida</th><th className="px-4 py-3 text-right">Stock anterior</th><th className="px-4 py-3 text-right">Stock resultante</th></tr></thead><tbody className="divide-y divide-slate-100">{movements.map(item => <tr key={item.movementId} className="hover:bg-slate-50/70"><td className="whitespace-nowrap px-4 py-4"><span className="inline-flex items-center gap-2 font-semibold text-slate-800"><Clock3 size={14} className="text-slate-400"/>{dateTime(item.soldAt)}</span></td><td className="px-4 py-4"><p className="font-semibold text-slate-800">{item.channel === 'Pedido web' ? `Pedido web #${item.orderId ?? '—'}` : item.saleId ? `Venta presencial #${item.saleId}` : 'Venta presencial · registro histórico'}</p><p className="mt-0.5 text-xs text-slate-500">Referencia #{item.movementId}</p></td><td className="px-4 py-4 text-right font-bold text-red-600">−{item.quantity}</td><td className="px-4 py-4 text-right text-slate-600">{item.stockBefore ?? '—'}</td><td className="px-4 py-4 text-right font-bold text-slate-900">{item.stockAfter ?? '—'}</td></tr>)}</tbody></table></div>}
        <p className="mt-4 text-xs leading-5 text-slate-400">Las fechas se muestran en hora de Lima. Los movimientos antiguos que no guardaban una referencia de venta se identifican como registros históricos; no se inventa un número de operación.</p>
      </div>
      <footer className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-4"><button type="button" onClick={onClose} className="rounded-xl bg-[#132B43] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d3b5c]">Volver al inventario</button></footer>
    </section>
  </div>;
}
