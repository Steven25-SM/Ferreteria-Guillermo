import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '../lib/api';
import { adminApi } from '../lib/adminApi';
import BillingPanel from '../components/BillingPanel';

const money = value => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(value || 0));
const dateTime = value => value ? new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima'
}).format(new Date(value)) : '—';

export default function Receipt({ admin = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    const request = admin
      ? adminApi.get(`/admin/orders/${id}/receipt`)
      : api.get(`/orders/${id}/receipt`);
    request.then(response => { if (live) setReceipt(response.data); })
      .catch(err => { if (live) setError(err.response?.data?.message || 'No se pudo cargar la boleta. Verifica que el pago esté confirmado.'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [id, admin]);

  if (loading) return <main className="min-h-[70vh] grid place-items-center text-slate-500">Cargando boleta…</main>;
  if (error || !receipt) return <main className="min-h-[70vh] grid place-items-center p-6"><div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center"><p className="font-bold text-red-700">{error || 'Boleta no disponible'}</p><button onClick={() => navigate(admin ? '/admin' : '/mis-pedidos')} className="mt-5 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Volver</button></div></main>;

  return <main className="receipt-page min-h-screen bg-paper px-4 py-8 md:py-12">
    <div className="mx-auto mb-6 max-w-3xl"><BillingPanel orderId={id} admin={admin}/></div>
    <div className="no-print mx-auto mb-5 flex max-w-3xl flex-wrap items-center justify-between gap-3">
      <button onClick={() => navigate(admin ? '/admin' : '/mis-pedidos')} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700"><ArrowLeft size={16}/> Volver</button>
      <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"><Printer size={17}/> Imprimir boleta</button>
    </div>

    <article className="receipt-paper mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 md:p-10">
      <header className="flex flex-col gap-5 border-b-2 border-slate-900 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-4">
          <img src="/logo-emblema.png" alt="" className="h-16 w-16 object-contain"/>
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-orange-600">Ferretería</p><h1 className="font-display text-4xl text-slate-900">GUILLERMO</h1><p className="mt-1 text-xs text-slate-500">Comercialización de artículos de ferretería</p></div>
        </div>
        <div className="rounded-xl border-2 border-slate-900 px-5 py-3 text-center sm:min-w-52"><p className="text-xs font-bold tracking-[.15em]">RESUMEN INTERNO DE COMPRA</p><p className="mt-2 font-mono text-lg font-bold">{receipt.receiptNumber}</p><p className="mt-1 text-[10px] font-bold uppercase text-emerald-700">Pago verificado · sin validez tributaria</p></div>
      </header>

      <section className="grid gap-4 border-b border-slate-200 py-6 text-sm sm:grid-cols-2">
        <div><p className="text-xs font-bold uppercase text-slate-400">Fecha de emisión</p><p className="mt-1 font-semibold text-slate-800">{dateTime(receipt.issuedAt)}</p></div>
        <div><p className="text-xs font-bold uppercase text-slate-400">Pedido web</p><p className="mt-1 font-semibold text-slate-800">#{receipt.orderId}</p></div>
        <div><p className="text-xs font-bold uppercase text-slate-400">Cliente</p><p className="mt-1 font-semibold text-slate-800">{receipt.customerName || '—'}</p></div>
        <div><p className="text-xs font-bold uppercase text-slate-400">Correo</p><p className="mt-1 break-all font-semibold text-slate-800">{receipt.customerEmail || '—'}</p></div>
        <div><p className="text-xs font-bold uppercase text-slate-400">Teléfono</p><p className="mt-1 font-semibold text-slate-800">{receipt.customerPhone || 'No registrado'}</p></div>
        <div><p className="text-xs font-bold uppercase text-slate-400">Medio de pago</p><p className="mt-1 font-semibold text-slate-800">{receipt.paymentMethod}</p></div>
      </section>

      <section className="py-6">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">Detalle de productos</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead><tr className="border-b-2 border-slate-800 text-left text-[11px] uppercase text-slate-500"><th className="py-3 pr-3">Producto</th><th className="px-2 py-3 text-center">Cant.</th><th className="px-2 py-3 text-right">P. unitario</th><th className="py-3 pl-2 text-right">Importe</th></tr></thead>
            <tbody>{receipt.products?.map(line=><tr key={line.productId} className="border-b border-slate-100"><td className="py-3 pr-3"><p className="font-semibold text-slate-800">{line.productName}</p><p className="mt-0.5 text-[10px] text-slate-400">SKU: {line.sku || '—'}</p></td><td className="px-2 py-3 text-center">{line.quantity}</td><td className="px-2 py-3 text-right whitespace-nowrap">{money(line.unitPrice)}</td><td className="py-3 pl-2 text-right font-semibold whitespace-nowrap">{money(line.subtotal)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="ml-auto max-w-sm border-t-2 border-slate-900 pt-4">
        <div className="flex items-center justify-between gap-4 text-lg font-bold text-slate-900"><span>TOTAL</span><span>{money(receipt.total)}</span></div>
      </section>

      <footer className="mt-10 border-t border-dashed border-slate-300 pt-6 text-center">
        <p className="font-display text-lg font-bold text-slate-900">¡Gracias por tu compra!</p>
        <p className="mt-2 text-xs text-slate-500">Conserva este comprobante para cualquier consulta relacionada con tu pedido.</p>
        <p className="mt-5 text-[10px] leading-relaxed text-slate-400">Documento interno de venta generado por Ferretería Guillermo. No constituye un comprobante electrónico autorizado por SUNAT ni reemplaza una boleta electrónica tributaria.</p>
      </footer>
    </article>
  </main>;
}
