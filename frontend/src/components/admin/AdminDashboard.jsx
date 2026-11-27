import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, BarChart3, Calendar, ClipboardList, Package, PackageCheck, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};
const money = value => `S/ ${Number(value || 0).toFixed(2)}`;
const dayNumber = value => Number(String(value).slice(-2));

export default function AdminDashboard({ products = [], orders = [], onOpenInventory }) {
  const [month, setMonth] = useState(currentMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    adminApi.get('/admin/analytics/overview', { params: { month } })
      .then(response => { if (live) setData(response.data); })
      .catch(() => { if (live) setError('No se pudieron cargar las estadísticas de ventas.'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [month]);

  const lowStock = useMemo(() => products.filter(p => p.active && Number(p.stock) <= Number(p.minimumStock)).slice(0, 5), [products]);
  const daily = data?.dailySales || [];
  const chartDays = useMemo(() => {
    const [year, monthNumber] = month.split('-').map(Number);
    const count = new Date(year, monthNumber, 0).getDate();
    const byDate = new Map(daily.map(item => [item.date, item]));
    return Array.from({ length: count }, (_, index) => {
      const day = String(index + 1).padStart(2, '0');
      const date = `${month}-${day}`;
      return { date, revenue: Number(byDate.get(date)?.revenue || 0), unitsSold: Number(byDate.get(date)?.unitsSold || 0) };
    });
  }, [daily, month]);
  const maxRevenue = Math.max(1, ...chartDays.map(item => item.revenue));
  const pendingOrders = orders.filter(order => ['PAYMENT_REVIEW', 'REFUND_PENDING'].includes(order.status)).length;

  return <div className="space-y-7">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#172333]">Rendimiento de la ferretería</h2>
        <p className="text-sm text-slate-500 mt-1">Ventas locales y pedidos web con pago verificado.</p>
      </div>
      <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">
        <Calendar size={17} className="text-[#EA580C]" />
        <input aria-label="Mes de estadísticas" type="month" value={month} onChange={event => setMonth(event.target.value)} className="bg-transparent outline-none" />
      </label>
    </div>

    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[
        [Wallet, 'Ventas del mes', money(data?.revenue), 'Ingresos registrados'],
        [PackageCheck, 'Unidades vendidas', Number(data?.unitsSold || 0).toLocaleString('es-PE'), 'Productos vendidos'],
        [Receipt, 'Transacciones', Number(data?.transactions || 0).toLocaleString('es-PE'), 'Ventas y pedidos pagados'],
        [TrendingUp, 'Ticket promedio', money(data?.averageTicket), 'Ingreso por transacción'],
      ].map(([Icon, label, value, note]) => <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_5px_22px_rgba(23,35,51,.04)]">
        <div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-50 text-[#EA580C]"><Icon size={18}/></span></div>
        <p className="mt-4 font-display text-2xl md:text-3xl font-extrabold text-[#172333]">{loading ? '…' : value}</p>
        <p className="mt-1 text-xs text-slate-400">{note}</p>
      </div>)}
    </div>

    <div className="grid xl:grid-cols-[1.55fr_1fr] gap-5">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 md:p-6 shadow-[0_5px_22px_rgba(23,35,51,.04)]">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div><h3 className="font-display font-extrabold text-lg">Ventas por día</h3><p className="text-xs text-slate-400 mt-1">Ingresos diarios del mes seleccionado</p></div>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><BarChart3 size={20}/></span>
        </div>
        {loading ? <div className="h-56 grid place-items-center text-sm text-slate-400">Cargando gráfico…</div> : data?.transactions ? <div className="h-56 flex items-end gap-[3px] sm:gap-1 border-b border-slate-100 pb-2">
          {chartDays.map(item => <div key={item.date} className="group relative flex-1 h-full flex items-end justify-center">
            <div title={`${item.date}: ${money(item.revenue)} · ${item.unitsSold} unidades`} className="w-full max-w-5 rounded-t-md bg-gradient-to-t from-[#C2410C] to-[#FB923C] transition-all duration-300 group-hover:brightness-110" style={{ height: `${item.revenue > 0 ? Math.max(5, (item.revenue / maxRevenue) * 100) : 1}%` }} />
            <span className="absolute -bottom-6 text-[9px] text-slate-400">{dayNumber(item.date) === 1 || dayNumber(item.date) % 5 === 0 ? dayNumber(item.date) : ''}</span>
          </div>)}
        </div> : <div className="h-56 grid place-items-center text-center text-sm text-slate-400"><div><BarChart3 size={30} className="mx-auto mb-2 opacity-40"/>Todavía no hay ventas registradas en este mes.</div></div>}
        <div className="mt-9 flex items-center justify-between text-xs text-slate-400"><span>Días del mes</span><span className="font-semibold text-[#C2410C]">{money(data?.revenue)} acumulados</span></div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-5 md:p-6 shadow-[0_5px_22px_rgba(23,35,51,.04)]">
        <div className="flex items-center justify-between mb-5"><div><h3 className="font-display font-extrabold text-lg">Más vendidos</h3><p className="text-xs text-slate-400 mt-1">Por unidades en el mes</p></div><Package size={20} className="text-[#EA580C]"/></div>
        {data?.topProducts?.length ? <div className="space-y-4">{data.topProducts.map((product, index) => {
          const max = Math.max(1, ...data.topProducts.map(item => item.unitsSold));
          return <div key={product.productId} className="flex items-center gap-3">
            <span className="w-5 text-xs font-extrabold text-slate-400">{index + 1}</span>
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-orange-50 grid place-items-center">{product.imageUrl ? <img src={product.imageUrl} alt="" className="h-full w-full object-contain"/> : <Package size={17} className="text-slate-300"/>}</div>
            <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><p className="truncate text-xs font-bold text-slate-700">{product.name}</p><span className="shrink-0 text-xs font-extrabold">{product.unitsSold} un.</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#EA580C]" style={{ width: `${(product.unitsSold / max) * 100}%` }}/></div><p className="mt-1 text-[10px] text-slate-400">{money(product.revenue)}</p></div>
          </div>;
        })}</div> : <p className="py-10 text-center text-sm text-slate-400">Sin productos vendidos en este periodo.</p>}
      </section>
    </div>

    <div className="grid lg:grid-cols-2 gap-5">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 md:p-6">
        <div className="flex items-center justify-between gap-3"><div><h3 className="font-display font-extrabold">Alertas de inventario</h3><p className="text-xs text-slate-400 mt-1">Productos que necesitan reposición</p></div><AlertTriangle className="text-amber-500" size={20}/></div>
        {lowStock.length ? <div className="mt-4 divide-y divide-slate-100">{lowStock.map(product => <div key={product.id} className="flex items-center justify-between gap-3 py-3"><span className="truncate text-sm font-semibold">{product.name}</span><span className="shrink-0 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{product.stock} en stock</span></div>)}</div> : <p className="mt-4 text-sm text-slate-400">No hay alertas de stock bajo.</p>}
        <button onClick={onOpenInventory} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#EA580C] hover:text-[#C2410C]">Revisar inventario <ArrowRight size={15}/></button>
      </section>
      <section className="rounded-2xl border border-slate-100 bg-[#172d37] p-5 md:p-6 text-white">
        <div className="flex items-center justify-between"><div><h3 className="font-display font-extrabold">Actividad pendiente</h3><p className="text-xs text-slate-300 mt-1">Revisión necesaria por el administrador</p></div><ClipboardList size={21} className="text-orange-300"/></div>
        <p className="mt-5 font-display text-4xl font-extrabold">{pendingOrders}</p>
        <p className="mt-1 text-sm text-slate-300">Pagos por verificar o devoluciones pendientes.</p>
        <p className="mt-4 text-xs text-slate-400">Los pedidos web solo cuentan como ventas cuando el pago ha sido verificado.</p>
      </section>
    </div>
  </div>;
}
