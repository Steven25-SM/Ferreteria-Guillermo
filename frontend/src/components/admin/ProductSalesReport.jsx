import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Package, Store, ShoppingBag } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};
const formatDay = value => new Intl.DateTimeFormat('es-PE', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
}).format(new Date(`${value}T12:00:00Z`));
const formatTime = value => value ? new Intl.DateTimeFormat('es-PE', {
  hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima'
}).format(new Date(value)) : 'Hora no disponible';

export default function ProductSalesReport({ products = [] }) {
  const [productId, setProductId] = useState('');
  const [month, setMonth] = useState(currentMonth);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!productId && products.length) setProductId(String(products[0].id));
  }, [products, productId]);

  useEffect(() => {
    if (!productId) return;
    let live = true;
    setLoading(true);
    setError('');
    setReport(null);
    adminApi.get(`/admin/inventory/product-sales/${productId}`, { params: { month } })
      .then(response => { if (live) setReport(response.data); })
      .catch(() => { if (live) setError('No se pudo cargar el historial de ventas de este producto.'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [productId, month]);

  const product = products.find(item => String(item.id) === String(productId));
  const groups = useMemo(() => {
    const byDate = new Map();
    for (const movement of report?.movements || []) {
      if (!byDate.has(movement.date)) byDate.set(movement.date, []);
      byDate.get(movement.date).push(movement);
    }
    return [...byDate.entries()].map(([date, movements]) => ({
      date,
      movements,
      units: movements.reduce((sum, movement) => sum + Number(movement.quantity || 0), 0)
    }));
  }, [report]);

  return <div className="space-y-6">
    <section className="rounded-2xl border border-slate-100 bg-[#f6f4ef] p-5 md:p-6">
      <div className="flex flex-col lg:flex-row lg:items-end gap-4">
        <label className="flex-1 text-xs font-extrabold text-slate-500">PRODUCTO
          <select value={productId} onChange={event => setProductId(event.target.value)} className="input mt-2 text-sm font-semibold" disabled={!products.length}>
            {products.map(item => <option key={item.id} value={item.id}>{item.name}{!item.active ? ' · Inactivo' : ''}</option>)}
          </select>
        </label>
        <label className="text-xs font-extrabold text-slate-500">MES A CONSULTAR
          <span className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-[10px]"><Calendar size={16} className="text-[#EA580C]"/><input type="month" value={month} onChange={event => setMonth(event.target.value)} className="min-w-0 bg-transparent text-sm font-semibold outline-none"/></span>
        </label>
      </div>
    </section>

    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

    {product && <section className="rounded-2xl border border-slate-100 bg-[#f6f4ef] p-5 md:p-6 shadow-[0_5px_22px_rgba(23,35,51,.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-[#fff8f1] grid place-items-center">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain"/> : <Package size={35} className="text-slate-300"/>}</div>
        <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#EA580C]">HISTORIAL DE VENTAS POR PRODUCTO</p><h2 className="mt-2 font-display text-xl md:text-2xl font-extrabold text-[#172333]">{product.name}</h2><p className="mt-1 text-sm text-slate-500">{product.categoryName} · SKU {product.sku}</p><p className="mt-2 text-xs text-slate-400">Stock actual: <b className="text-slate-700">{product.stock} unidades</b></p></div>
      </div>
    </section>}

    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-[#f6f4ef]">
      <div className="border-b border-slate-100 p-5 md:p-6"><h3 className="font-display text-lg font-extrabold">Historial diario de salidas por venta</h3><p className="text-xs text-slate-400 mt-1">Cada registro muestra las unidades vendidas y el stock antes y después del descuento. Se incluyen ventas presenciales y pedidos web con pago verificado.</p></div>
      {loading ? <p className="p-8 text-center text-sm text-slate-400">Consultando movimientos…</p> : groups.length ? <div className="divide-y divide-slate-100">
        {groups.map(group=><section key={group.date} className="p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold capitalize text-sm text-slate-800">{formatDay(group.date)}</h4>
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-extrabold text-red-600">−{group.units} {group.units === 1 ? 'unidad' : 'unidades'} ese día</span>
          </div>
          <div className="space-y-3">
            {group.movements.map(movement=><article key={movement.movementId} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-bold text-slate-700">{formatTime(movement.soldAt)}</span>
                    <span>·</span>
                    {movement.channel === 'Pedido web' ? <ShoppingBag size={14}/> : <Store size={14}/>}
                    <span>{movement.channel}</span>
                    {movement.orderId && <span>· Pedido #{movement.orderId}</span>}
                  </div>
                  {movement.stockBefore !== null && movement.stockBefore !== undefined && movement.stockAfter !== null && movement.stockAfter !== undefined ? <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span>Stock anterior <b className="text-slate-800">{movement.stockBefore}</b></span><ArrowRight size={14} className="text-slate-400"/><span>Stock posterior <b className="text-slate-800">{movement.stockAfter}</b></span></div> : <p className="mt-2 text-xs text-amber-700">No fue posible reconstruir el stock de este movimiento con el historial disponible.</p>}
                </div>
                <span className="shrink-0 font-display text-lg font-extrabold text-red-600">−{movement.quantity} {movement.quantity === 1 ? 'unidad' : 'unidades'}</span>
              </div>
            </article>)}
          </div>
        </section>)}
      </div> : <div className="p-10 text-center"><ShoppingBag size={30} className="mx-auto text-slate-300"/><p className="mt-3 font-bold text-slate-700">Sin ventas registradas</p><p className="mt-1 text-sm text-slate-400">Cuando este producto se venda, aquí aparecerá el día, las unidades descontadas y el stock antes y después de cada venta.</p></div>}
    </section>
  </div>;
}
