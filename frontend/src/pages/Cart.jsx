import { PAYMENT_CONTACTS, PAYMENT_QR } from '../config/payment';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, X, Minus, Plus, CreditCard } from 'lucide-react';
import { trackInteraction } from '../lib/interactions';
import { useAuth } from '../components/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api, getError } from '../lib/api';
import { ProductGrid } from '../components/ProductGrid';

function loadCart() {
  try { const value = JSON.parse(localStorage.getItem('fgcart') || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
export default function Cart() {
  const [cart, setCart] = useState(loadCart);
  const [message, setMessage] = useState('');
  const [related, setRelated] = useState([]);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [method, setMethod] = useState('YAPE');
  const [busy, setBusy] = useState(false);
  const total = cart.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0);
  useEffect(() => {
    let active = true;
    const ids = [...new Set(cart.map(item => item.id))].slice(0, 4);
    if (!ids.length) { setRelated([]); return () => { active = false; }; }
    Promise.all(ids.map(id => api.get('/products/' + id + '/also-bought').then(r => r.data || []).catch(() => [])))
      .then(rows => {
        if (!active) return;
        const inCart = new Set(cart.map(item => item.id));
        const unique = new Map();
        rows.flat().filter(p => !inCart.has(p.id)).forEach(p => unique.set(p.id, p));
        setRelated([...unique.values()].slice(0, 4));
      });
    return () => { active = false; };
  }, [cart]);
  function save(next) {
    if (user) cart.filter(item => !next.some(x => x.id === item.id)).forEach(item => trackInteraction('CART_REMOVE', item.id));
    setCart(next); localStorage.setItem('fgcart', JSON.stringify(next)); window.dispatchEvent(new Event('fg-cart'));
  }
  function changeQuantity(id, delta) {
    save(cart.map(item => item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  }
  async function send() {
    if (!/^[0-9]{9}$/.test(PAYMENT_CONTACTS[method]||'') || !PAYMENT_QR[method]) { setMessage('El QR y número oficial de '+method+' aún no están configurados. No es posible iniciar pagos.'); return; }
    if (!user) { navigate('/login', { state: { from: '/carrito' } }); return; }
    if (busy) return;
    setBusy(true);setMessage('');
    try {
      const response = await api.post('/orders', {paymentMethod: method, items: cart.map(i => ({productId:i.id,quantity:i.quantity}))});
      navigate('/pago/' + response.data.id);
    } catch (e) {
      setMessage(getError(e));
    } finally {setBusy(false);}
  }
  return <main className="container-page py-16 max-w-5xl min-h-[65vh]">
    <p className="text-xs tracking-[.2em] font-bold text-[#EA580C]">COMPRA EN LÍNEA</p>
    <h1 className="font-display text-4xl font-extrabold mt-3">Tu carrito</h1>
    <p className="text-slate-500 mt-3">Revisa tus productos. Iniciar el pago no reserva ni descuenta inventario: la disponibilidad se confirma cuando la tienda verifica el ingreso.</p>
    {message && <p role="status" className="mt-5 rounded-xl bg-orange-50 p-4 text-sm text-orange-900">{message}</p>}
    {!cart.length ? <div className="py-20 text-center"><Package size={42} className="mx-auto text-slate-300"/><h2 className="text-xl font-bold mt-4">Tu carrito está vacío</h2><Link className="btn inline-block mt-6" to="/catalogo">Explorar catálogo</Link></div> : <div className="mt-9 grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="space-y-3">{cart.map(item => <div key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 p-4">
        <div className="w-20 h-20 rounded-xl picture-fallback overflow-hidden shrink-0">{item.imageUrl && <img src={item.imageUrl} alt="" className="w-full h-full object-contain"/>}</div>
        <div className="min-w-[140px] flex-1"><p className="font-bold">{item.name}</p><p className="text-sm text-slate-500">S/ {Number(item.price).toFixed(2)} por unidad</p></div>
        <div className="flex items-center gap-3"><button type="button" aria-label={'Restar una unidad de '+item.name} onClick={()=>changeQuantity(item.id,-1)} className="rounded-full border p-2 hover:bg-orange-50"><Minus size={15}/></button><span className="font-bold tabular-nums">{item.quantity}</span><button type="button" aria-label={'Agregar una unidad de '+item.name} onClick={()=>changeQuantity(item.id,1)} className="rounded-full border p-2 hover:bg-orange-50"><Plus size={15}/></button></div>
        <button type="button" aria-label={'Quitar '+item.name} className="text-slate-500 hover:text-red-500" onClick={()=>save(cart.filter(x=>x.id!==item.id))}><X size={19}/></button>
      </div>)}</div>
      <aside className="h-fit rounded-2xl border border-slate-200 p-6 space-y-5"><h2 className="font-display text-xl font-bold">Resumen de compra</h2><p className="text-sm text-slate-500">{cart.reduce((n,p)=>n+p.quantity,0)} unidades · {cart.length} productos distintos</p><p className="flex justify-between font-bold text-xl">Total <span>S/ {total.toFixed(2)}</span></p><p className="text-xs text-slate-500">Pago directo con Yape o Plin, sin pasarela. El stock se descuenta solo cuando la tienda confirma el dinero recibido.</p><p className="text-xs text-amber-800 rounded-lg bg-amber-50 p-3">No se apartan unidades mientras pagas. Si se agotan tras tu transferencia, la tienda deberá gestionar tu devolución.</p>
        <label className="text-sm font-bold block" htmlFor="payment-method">Método de pago</label>
        <select id="payment-method" className="w-full rounded-xl border border-slate-200 p-3" value={method} onChange={e=>setMethod(e.target.value)}><option value="YAPE">Yape</option><option value="PLIN">Plin</option></select>
        <button type="button" disabled={busy} onClick={send} className="btn w-full flex items-center justify-center gap-2"><CreditCard size={19}/> {busy?'Procesando...':'Continuar al pago'}</button></aside>
    </div>}
    {cart.length > 0 && related.length > 0 && <section className="mt-14 border-t border-slate-100 pt-10">
      <h2 className="font-display text-2xl font-extrabold mb-2">Otros clientes también compraron</h2>
      <p className="text-sm text-slate-500 mb-7">Productos complementarios adquiridos juntos en ventas anteriores.</p>
      <ProductGrid products={related}/>
    </section>}
  </main>;
}
