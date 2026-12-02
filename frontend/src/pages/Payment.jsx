import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Copy, CreditCard, ShieldCheck, X } from 'lucide-react';
import { api, getError } from '../lib/api';
import { PAYMENT_CONTACTS, PAYMENT_QR } from '../config/payment';
import {useAuth} from '../components/AuthContext';

const LABELS = { PENDING_PAYMENT: 'Pendiente de pago', PAYMENT_REVIEW: 'Pago por verificar', PAID: 'Pago verificado', COMPLETED: 'Entregado', EXPIRED: 'Plazo de aviso vencido', REJECTED: 'Rechazado', CANCELLED: 'Cancelado', REFUND_PENDING: 'Pago recibido: devolución pendiente', REFUNDED: 'Dinero devuelto' };
const CANCELLED = ['CANCELLED', 'EXPIRED', 'REJECTED', 'REFUNDED'];
// Identidad visual del medio de pago. No modifica la validación ni el flujo de cobro.
const THEMES = {
  YAPE: {
    header: 'bg-[#6E0091]',
    accent: 'text-[#750095]', surface: 'bg-[#FAF1FC]', border: 'border-[#E8CFEE]',
    button: 'bg-[#71008E] hover:bg-[#590071]', secondary: 'bg-[#EDFDF9] text-[#075D55] hover:bg-[#D5F8F0]',
    focus: 'focus:border-[#71008E] focus:ring-[#E8CFEE]',
  },
  PLIN: {
    header: 'bg-[#00798C]',
    accent: 'text-[#00879A]', surface: 'bg-[#EDFDFD]', border: 'border-[#BDECEE]',
    button: 'bg-[#008DA2] hover:bg-[#007589]', secondary: 'bg-[#E8F9FD] text-[#06798C] hover:bg-[#D5F3F9]',
    focus: 'focus:border-[#008DA2] focus:ring-[#BDECEE]',
  },
};

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {user,loading:sessionLoading}=useAuth();
  const [order, setOrder] = useState(null);
  const [orderLoading,setOrderLoading]=useState(true);
  const [step, setStep] = useState(1);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());
  const [demo, setDemo] = useState(null);
  const [receiptKind,setReceiptKind]=useState('BOLETA'),[receiptEmail,setReceiptEmail]=useState(''),[buyerName,setBuyerName]=useState(''),[buyerDocument,setBuyerDocument]=useState(''),[buyerAddress,setBuyerAddress]=useState('');
  useEffect(()=>{setReceiptEmail(user?.email||'');setBuyerName(user?.name||'');},[user?.id]);
  useEffect(() => { api.get('/store-status').then(r => setDemo(r.data.demo === true)).catch(() => {}); }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if(!user)return;
    let active = true;
    setOrderLoading(true);
    const load = () => api.get('/orders/mine').then(({data}) => {
      if (!active) return;
      const found = data.find(row => String(row.id) === String(id)) || null;
      setOrder(found);
      if (found && !['PENDING_PAYMENT'].includes(found.status)) setStep(3);
    }).catch(() => { if (active) setError('No se pudo consultar el pedido. Inicia sesión nuevamente si es necesario.'); }).finally(()=>{if(active)setOrderLoading(false);});
    load();
    const timer = window.setInterval(load, 12000);
    return () => { active = false; window.clearInterval(timer); };
  }, [id,user?.id]);

  const seconds = Math.max(0, Math.ceil((Date.parse(order?.expiresAt || '') - now) / 1000) || 0);
  const pending = order?.status === 'PENDING_PAYMENT' && seconds > 0;
  const method = order?.paymentMethod || 'YAPE';
  const number = String(PAYMENT_CONTACTS[method] || '').replace(/\D/g, '');
  const qr = PAYMENT_QR[method];
  const theme = THEMES[method] || THEMES.YAPE;
  const configured = Boolean(qr);
  const operationValid = method === 'YAPE' ? /^[0-9]{3}$/.test(code.trim()) : /^[A-Za-z0-9-]{4,40}$/.test(code.trim());

  async function submit(e) {
    e.preventDefault();
    if (!pending || !operationValid || busy) return;
    setBusy(true); setError('');
    try {
      const {data} = await api.post(`/orders/${id}/proof`, {operationCode: code.trim(),receiptKind,receiptEmail:receiptEmail.trim(),buyerName:buyerName.trim(),buyerDocument:buyerDocument.trim(),buyerAddress:buyerAddress.trim()});
      setNotice(data.message || 'Tu aviso se envió para revisión.');
      setOrder(prev => ({...prev, status: 'PAYMENT_REVIEW'}));
      setStep(3);
    } catch (err) { setError(getError(err)); } finally { setBusy(false); }
  }
  async function cancel() {
    if (!window.confirm('¿Cancelar este intento de pago?')) return;
    setBusy(true); setError('');
    try {
      await api.post(`/orders/${id}/cancel`);
      setOrder(prev => ({...prev, status: 'CANCELLED'}));
      setStep(3);
    } catch (err) { setError(getError(err)); } finally { setBusy(false); }
  }
  // Vaciar el carrito únicamente después de que el backend acepte el aviso
  // de pago. No vaciarlo por cerrar un intento de pago sin confirmar.
  const clearCompletedCart = () => {
    if (!['PAYMENT_REVIEW', 'PAID', 'COMPLETED'].includes(order?.status)) return;
    localStorage.removeItem('fgcart');
    window.dispatchEvent(new Event('fg-cart'));
  };
  const close = () => {
    clearCompletedCart();
    navigate('/mis-pedidos');
  };

  if(sessionLoading)return <main className="container-page py-12">Comprobando tu sesión…</main>;
  if(!user)return <Navigate to="/login" replace state={{from:'/pago/'+id}}/>;
  return <main className="relative flex min-h-[calc(100vh-72px)] items-center justify-center bg-steel pegboard px-4 py-10">
    <section role="dialog" aria-modal="true" aria-label={`Pago del pedido ${id}`} className="relative w-full max-w-[570px] overflow-hidden rounded-2xl border border-white/10 bg-[#f6f4ef] shadow-2xl">
      <div className={`${theme.header} px-7 py-6 text-white sm:px-9`}>
        <div className="flex items-start justify-between gap-3">
          <div className="pr-3"><h1 className="font-display text-3xl leading-tight sm:text-[34px]">{step === 1 ? demo ? '1. QR de Yape de la ferretería' : `1. Realiza tu pago por ${method === 'YAPE' ? 'Yape' : 'Plin'}` : step === 2 ? method === 'YAPE' ? '2. Ingresa el código de seguridad de Yape' : '2. Ingresa el código de operación de Plin' : '3. Pedido en espera de confirmación'}</h1></div>
          <button type="button" onClick={close} aria-label="Cerrar" className="rounded-full p-2 transition hover:bg-white/20"><X size={22}/></button>
        </div>
        <div className="mt-5 flex items-center gap-2" aria-label={`Paso ${step} de 3`}>
          {[1,2,3].map(n => <div key={n} className={'h-1.5 flex-1 rounded-full transition-colors ' + (n <= step ? 'bg-white' : 'bg-white/30')} />)}
        </div>
      </div>
      <div className="px-6 py-7 sm:px-9 sm:py-8">
        {!order ? <div className="text-center text-slate-600"><p>{error||(orderLoading?'Cargando información del pedido…':'No encontramos este pedido en tu cuenta.')}</p>{!orderLoading&&<Link className="btn mt-5" to="/mis-pedidos">Ver mis pedidos</Link>}</div> : <>
          {step === 1 && <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3">
            <span className="text-sm text-slate-600">Total del pedido</span>
            <strong className="font-display text-3xl text-slate-900">S/ {Number(order.total).toFixed(2)}</strong>
          </div>}
          {order.status === 'PENDING_PAYMENT' && <div className={`mb-5 flex items-center gap-2 text-sm font-semibold ${theme.accent}`}>
            <Clock3 size={18}/><span>Plazo para informar el pago: {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')} restantes</span>
          </div>}
          {step === 1 && order.status === 'PENDING_PAYMENT' && <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600">{demo ? 'Este es el QR de Yape proporcionado por la ferretería. El catálogo todavía usa precios de prueba: no pagues pedidos de demostración.' : 'Escanea el QR y verifica el destinatario en Yape antes de confirmar. El stock se confirma cuando la tienda verifica el dinero recibido.'}</p>
            {configured ? <>
              {number&&<div className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${theme.border} ${theme.surface}`}>
                <div><p className="text-xs font-medium text-slate-500">Número oficial de {method}</p><p className="mt-1 text-xl font-extrabold tracking-wide text-slate-900">{number}</p></div>
                <button type="button" onClick={()=>navigator.clipboard?.writeText(number)} aria-label="Copiar número" title="Copiar número" className={`rounded-xl p-3 transition ${theme.secondary}`}><Copy size={19}/></button>
              </div>}
              <div className={`mx-auto flex w-full max-w-[420px] items-center justify-center overflow-hidden rounded-2xl border p-1.5 ${theme.border} bg-white`}>
                <img src={qr} alt={`QR de ${method} proporcionado por Ferretería Guillermo`} className="block h-auto max-h-[440px] w-full object-contain"/>
              </div>
            </> : <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">El QR y número oficial de {method} todavía no están configurados. No realices transferencias hasta que la ferretería publique los datos correctos.</p>}
            <button type="button" disabled={!pending || !configured} onClick={()=>setStep(2)} className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${theme.button}`}>{demo?'Continuar con prueba':'Siguiente'} <ArrowRight size={19}/></button>
          </div>}
          {step === 2 && order.status === 'PENDING_PAYMENT' && <form className="space-y-5" onSubmit={submit}>
            <div><p className="text-sm leading-relaxed text-slate-600">{demo ? 'Simula el aviso con el código 123 para Yape o DEMO-123 para Plin. No se realiza ninguna transferencia.' : method === 'YAPE' ? 'Ingresa el código de seguridad de 3 dígitos que aparece en el comprobante del pago realizado. No es tu PIN ni contraseña de acceso.' : 'Ingresa el número de operación o referencia que aparece en tu comprobante de Plin. Nunca ingreses contraseñas ni códigos de acceso.'}</p></div>
            <div><label htmlFor="operation-code" className="mb-2 block text-sm font-bold text-slate-800">{method === 'YAPE' ? 'Código de seguridad (3 dígitos)' : 'Número de operación / referencia'}</label>
              <input id="operation-code" value={code} onChange={e=>setCode(method === 'YAPE' ? e.target.value.replace(/\D/g, '').slice(0, 3) : e.target.value.slice(0, 40))} required minLength={method === 'YAPE' ? 3 : 4} maxLength={method === 'YAPE' ? 3 : 40} inputMode={method === 'YAPE' ? 'numeric' : 'text'} autoComplete="off" placeholder={method === 'YAPE' ? 'Ej.: 123' : 'Ej.: referencia del comprobante'} className={`w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none transition focus:ring-2 ${theme.focus}`}/>
              <p className="mt-2 text-xs text-slate-500">El sistema enviará tu aviso para revisión. No verifica automáticamente el pago.</p>
            </div>
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"><h2 className="text-lg font-bold text-slate-900">Datos de tu boleta o factura</h2><label className="block text-sm font-semibold">Tipo de comprobante<select className="input mt-2" value={receiptKind} onChange={e=>setReceiptKind(e.target.value)}><option value="BOLETA">Boleta</option><option value="FACTURA">Factura</option></select></label><label className="block text-sm font-semibold">Correo para recibir el comprobante<input className="input mt-2" type="email" required maxLength={255} autoComplete="email" value={receiptEmail} onChange={e=>setReceiptEmail(e.target.value)}/></label><label className="block text-sm font-semibold">{receiptKind==='FACTURA'?'Razón social del comprador':'Nombre del comprador'}<input className="input mt-2" required maxLength={160} value={buyerName} onChange={e=>setBuyerName(e.target.value)}/></label><label className="block text-sm font-semibold">{receiptKind==='FACTURA'?'RUC del comprador':'DNI o RUC del comprador (opcional)'}<input className="input mt-2" inputMode="numeric" required={receiptKind==='FACTURA'} maxLength={11} pattern={receiptKind==='FACTURA'?'[0-9]{11}':'[0-9]{8}|[0-9]{11}'} value={buyerDocument} onChange={e=>setBuyerDocument(e.target.value.replace(/\D/g,''))}/></label>{receiptKind==='FACTURA'&&<label className="block text-sm font-semibold">Dirección fiscal del comprador<input className="input mt-2" required maxLength={300} value={buyerAddress} onChange={e=>setBuyerAddress(e.target.value)}/></label>}<p className="text-xs leading-5 text-slate-500">Usaremos este correo para enviar el comprobante después de la entrega. Podrás revisar su estado en Mis pedidos.</p></div>
            <div className="flex gap-3"><button type="button" onClick={()=>setStep(1)} className="flex items-center gap-1 rounded-xl border border-slate-200 px-4 font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft size={17}/> Atrás</button>
              <button type="submit" disabled={!operationValid || !pending || busy} className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3.5 font-bold text-white transition disabled:opacity-40 ${theme.button}`}>{busy ? 'Enviando…' : demo ? 'Enviar aviso de prueba' : 'Ya pagué · Siguiente'} <ArrowRight size={18}/></button></div>
          </form>}
          {step === 3 && <div className="space-y-4 py-3 text-center">
            <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${theme.surface} ${theme.accent}`}><ShieldCheck size={42} strokeWidth={1.6}/></div>
            <h2 className="font-display text-4xl text-slate-900">{order.status === 'PAYMENT_REVIEW' ? 'Tu pedido está en espera de confirmación' : LABELS[order.status] || 'Estado del pedido'}</h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">{order.status === 'PAYMENT_REVIEW' ? 'Recibimos tu aviso. La ferretería verificará el ingreso en su aplicación de pago antes de confirmar el pedido. Te recomendamos consultar el estado en Mis pedidos.' : order.status === 'REFUNDED' ? 'La tienda registró la devolución del importe. Si no la recibiste, comunícate con la ferretería.' : CANCELLED.includes(order.status) ? 'Este intento de pago ya no está activo. Si transferiste, contacta a la ferretería para revisar el dinero recibido.' : order.status === 'REFUND_PENDING' ? 'La tienda comprobó el pago, pero no había stock suficiente. Debe devolverte el dinero; comunícate con la ferretería.' : order.status === 'PAID' ? 'El comercio confirmó el pago y descontó el stock una sola vez. Tu pedido está listo para el recojo.' : order.status === 'COMPLETED' ? 'El pedido ya fue entregado; el inventario no se descuenta nuevamente.' : 'Puedes revisar los detalles en Mis pedidos.'}</p>
            {notice && <p className={`text-sm font-medium ${theme.accent}`}>{notice}</p>}
            <Link to="/mis-pedidos" onClick={clearCompletedCart} className={`mt-3 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-bold text-white transition ${theme.button}`}><CheckCircle2 size={18}/> Ver mis pedidos</Link>
          </div>}
          {order.status === 'PENDING_PAYMENT' && seconds === 0 && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">El plazo para informar tu pago terminó. No realices la transferencia. Si ya transferiste dinero, comunícate con la ferretería.</p>}
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          {order.status === 'PENDING_PAYMENT' && <div className="mt-6 border-t border-slate-100 pt-4 text-center"><button type="button" disabled={busy} onClick={cancel} className="text-sm text-slate-500 underline-offset-4 hover:text-red-600 hover:underline">Cancelar intento y salir</button></div>}
        </>}
      </div>
    </section>
  </main>;
}
