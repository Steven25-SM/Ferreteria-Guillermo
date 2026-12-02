import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Boxes, ShoppingBasket, ClipboardList, BarChart3, Settings, Package, Plus, Search, Camera, ArrowDownToLine, ArrowUpFromLine, ScanLine, AlertTriangle, Bell, BellOff, Menu, X, LogOut, Trash2, Edit3 } from 'lucide-react';
import { api, getError } from '../lib/api';
import { adminApi } from '../lib/adminApi';
import { useAdminAuth } from '../components/AdminAuthContext';
import Brand from '../components/Brand';
import QuickSale from '../components/QuickSale';
import AdminDashboard from '../components/admin/AdminDashboard';
import ProductSalesHistory from '../components/admin/ProductSalesHistory';
import ProductFinder from '../components/admin/ProductFinder';
import BillingPanel from '../components/BillingPanel';
const menu = [['Resumen', LayoutDashboard], ['Inventario', Boxes], ['Buscar producto', ScanLine], ['Registrar venta', ShoppingBasket], ['Pedidos', ClipboardList]];
const blank = { name: '', sku: '', barcode: '', description: '', price: '', categoryId: '', imageUrl: '', initialStock: '0', minimumStock: '5' };
function money(n) { return 'S/ ' + Number(n || 0).toFixed(2); }
export default function Admin() { const [tab, setTab] = useState('Resumen'); const [alertsEnabled,setAlertsEnabled]=useState(false);const knownReviewIds=useRef(null);const audioContext=useRef(null); const [products, setProducts] = useState([]); const [categories, setCategories] = useState([]); const [orders, setOrders] = useState([]); const [detailOrderId,setDetailOrderId]=useState(null); const [historyProduct,setHistoryProduct]=useState(null); const [search, setSearch] = useState(''); const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(blank); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [menuOpen, setMenuOpen] = useState(false); const [working, setWorking] = useState(false); const [adjust, setAdjust] = useState(null); const [qty, setQty] = useState('1'); const [sale, setSale] = useState({ productId: '', quantity: '1', paymentMethod: 'CASH' }); const [photo, setPhoto] = useState(null); const [photoResults, setPhotoResults] = useState([]); const { admin: user, logoutAdmin: logout } = useAdminAuth(); const navigate = useNavigate(); async function load() { try {
    const [p, c, o] = await Promise.all([adminApi.get('/admin/products'), api.get('/categories'), adminApi.get('/admin/orders')]);
    setProducts(p.data);
    setCategories(c.data);
    setOrders(o.data);
}
catch (e) {
    setError(getError(e));
} } useEffect(() => { load(); }, []);
  useEffect(()=>{
    let active=true;
    const poll=async()=>{
      try{
        const response=await adminApi.get('/admin/orders');
        if(!active)return;
        const waiting=response.data.filter(o=>o.status==='PAYMENT_REVIEW').map(o=>o.id);
        if(knownReviewIds.current!==null && waiting.some(id=>!knownReviewIds.current.includes(id))){
          if(audioContext.current){
            const ctx=audioContext.current;
            const osc=ctx.createOscillator();const gain=ctx.createGain();
            osc.type='sine';osc.frequency.value=880;gain.gain.setValueAtTime(0.0001,ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.12,ctx.currentTime+0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.45);
            osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+0.5);
          }
        }
        knownReviewIds.current=waiting;
        setOrders(response.data);
      }catch{};
    };poll();const timer=setInterval(poll,8000);
    return()=>{active=false;clearInterval(timer)};
  },[]);
  const activateAlerts=async()=>{
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    if(!audioContext.current)audioContext.current=new Context();
    await audioContext.current.resume();setAlertsEnabled(true);
  };
 const shown = useMemo(() => products.filter(p => (p.name + ' ' + p.sku + ' ' + (p.barcode || '')).toLowerCase().includes(search.toLowerCase())), [products, search]); const low = products.filter(p => p.stock <= p.minimumStock); async function act(fn, success) { setWorking(true); setError(''); setMessage(''); try {
    const response=await fn();
    setMessage(response?.data?.message || success);
    await load();
    setModal(false);
    setAdjust(null);
    return true;
}
catch (e) {
    setError(getError(e));
    return false;
}
finally {
    setWorking(false);
} } function openNew() { setEditing(null); setForm(blank); setModal(true); } function openEdit(p) { setEditing(p.id); setForm({ ...blank, ...p, categoryId: p.categoryId || '', initialStock: 0 }); setModal(true); } async function submit(e) { e.preventDefault(); await act(() => editing ? adminApi.put('/admin/products/' + editing, form) : adminApi.post('/admin/products', form), editing ? 'Producto actualizado' : 'Producto creado'); } const set = (field, value) => setForm(f => ({ ...f, [field]: value })); function close() { setModal(false); setAdjust(null); } const Sidebar = () => <aside className={'bg-slate-950 text-white w-[260px] shrink-0 border-r border-white/10 flex-col h-[100dvh] overflow-y-auto overscroll-contain ' + (menuOpen ? 'flex fixed inset-y-0 left-0 z-50 shadow-xl' : 'hidden lg:flex')}>
<button type="button" aria-label="Cerrar menú administrativo" className="lg:hidden self-end p-4" onClick={() => setMenuOpen(false)}><X size={22}/></button>
<Link to="/" className="min-h-[108px] flex items-center px-5" aria-label="Ir a la tienda">
<Brand admin inverted />
</Link>
<div className="px-4 mt-5 space-y-1">{menu.map(([label, Icon]) => <button key={label} onClick={() => { setTab(label); setMenuOpen(false); setError(''); setMessage(''); }} className={'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-[13px] font-semibold ' + (tab === label ? 'bg-orange-600 text-white' : 'text-white/80 hover:bg-[#f6f4ef]/10 hover:text-white')}>
<Icon size={17}/>{label}
</button>)}
</div>
<div className="mx-4 mt-6 border-t border-white/25 pt-5 space-y-2">
<Link to="/" className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] font-semibold text-white/90 hover:bg-[#f6f4ef]/15 hover:text-white transition-colors">
<ArrowUpFromLine size={17}/> Volver a la tienda
</Link>
<button onClick={async () => { await logout(); navigate('/admin/login'); }} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13px] font-semibold text-white/90 hover:bg-[#f6f4ef]/15 hover:text-white transition-colors">
<LogOut size={17}/> Cerrar sesión
</button>
</div>
</aside>; return <div className="h-[100dvh] flex overflow-hidden bg-[#f6f4ef] text-ink">
<Sidebar />
<div className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-contain bg-paper">
<header className="h-[72px] bg-slate-900 text-white border-b-[3px] border-orange-600 flex items-center justify-between px-5 md:px-9">
<button className="lg:hidden min-h-11 min-w-11" aria-label="Abrir menú administrativo" onClick={() => setMenuOpen(true)}>
<Menu />
</button>
<div className="hidden lg:block text-sm text-slate-300">Panel de control <span className="mx-2">/</span> <b className="text-white">{tab}
</b>
</div>
</header>
<main className="px-5 md:px-9 py-10 max-w-[1520px] mx-auto">
<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 mb-8">
<div>
<h1 className="font-display h-page">{tab}
</h1>
<p className="text-slate-500 text-[15px] mt-2">{tab === 'Inventario' ? 'Controla tus productos y mantén el stock actualizado.' : tab === 'Registrar venta' ? 'Vende varios productos sin formularios complicados.' : tab === 'Pedidos' ? 'Revisa pedidos hechos desde la web.' : 'Información real de la ferretería.'}
</p>
</div>{tab === 'Inventario' && <div className="flex flex-wrap gap-3"><button onClick={() => setTab('Buscar producto')} className="btn-light min-h-11"><ScanLine size={17}/> Buscar por foto o código</button><button onClick={openNew} className="btn inline-flex items-center justify-center gap-2">
<Plus size={17}/> Agregar producto</button></div>}
</div>{error && <div className="bg-red-50 border border-red-200 text-red-800 text-sm p-4 rounded-lg mb-6">{error}
</div>}{message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-4 rounded-lg mb-6">{message}
</div>}{tab === 'Inventario' && <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-7">{[[Package, 'Productos', products.length], [Boxes, 'Unidades en stock', products.reduce((s, p) => s + p.stock, 0)], [AlertTriangle, 'Stock bajo', low.length], [ClipboardList, 'Pedidos pendientes', orders.filter(o => o.status === 'PAYMENT_REVIEW' || o.status === 'REFUND_PENDING').length]].map(([Icon, label, value]) => <div key={label} className="bg-[#f6f4ef] border border-slate-200 border-l-4 border-l-orange-600 rounded-xl p-5 md:p-6">
<div className="flex justify-between">
<span className="text-slate-500 text-xs font-semibold">{label}
</span>
<Icon size={18} className="text-orange-600"/>
</div>
<p className="font-display text-5xl mt-3">{value}
</p>
</div>)}
</div>}{tab === 'Inventario' && <>
<div className="bg-[#f6f4ef] border border-slate-200 rounded-2xl overflow-hidden">
<div className="p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
<div>
<h2 className="font-display text-2xl font-bold">Productos del inventario <span className="text-slate-400 text-xs font-normal ml-1">({shown.length} productos)</span>
</h2>
<p className="text-slate-400 text-xs mt-1">Información sincronizada con PostgreSQL</p>
</div>
<label className="relative">
<Search size={16} className="text-slate-400 absolute top-[13px] left-3"/>
<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nombre o SKU" className="input pl-9 text-xs sm:w-64"/>
</label>
</div>
<div className="md:hidden divide-y divide-slate-200">
{shown.map(p => <article key={p.id} className="p-4 space-y-4">
  <div className="flex gap-3 items-start">
    <button type="button" aria-label={`Ver historial de movimientos de ${p.name}`} onClick={() => setHistoryProduct(p)} className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 bg-white p-2">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="h-full w-full object-contain"/> : <Package size={24}/>}</button>
    <div className="min-w-0"><h3 className="font-semibold leading-snug break-words">{p.name}</h3><p className="mt-1 text-xs text-slate-500">{p.categoryName} · {p.sku}</p><p className="mt-2 text-lg font-bold">{money(p.price)}</p></div>
  </div>
  <p className="text-sm"><strong>{p.stock}</strong> unidades · {p.stock === 0 ? 'Agotado' : p.stock <= p.minimumStock ? 'Stock bajo' : 'Disponible'}</p>
  <div className="grid grid-cols-3 gap-2 text-sm">
    <button type="button" className="min-h-11 rounded-lg border border-slate-300 font-semibold" onClick={() => openEdit(p)}>Editar</button>
    <button type="button" className="min-h-11 rounded-lg bg-orange-600 text-white font-semibold" onClick={() => { setQty('1'); setAdjust(p); }}>Stock</button>
    <button type="button" className="min-h-11 rounded-lg border border-red-200 text-red-700" onClick={() => { if (window.confirm('¿Desactivar ' + p.name + '?')) act(() => adminApi.delete('/admin/products/' + p.id), 'Producto desactivado'); }}>Desactivar</button>
  </div>
</article>)}
</div>
<div className="hidden md:block overflow-auto">
<table className="data-table w-full whitespace-nowrap">
<thead>
<tr>{['Producto', 'Categoría', 'SKU', 'Stock', 'Precio', 'Estado', 'Acciones'].map(h => <th key={h}>{h}
</th>)}
</tr>
</thead>
<tbody>{shown.map(p => <tr key={p.id}>
<td>
<div className="flex items-center gap-3">
<button type="button" title={`Ver historial de ${p.name}`} aria-label={`Ver historial de movimientos de ${p.name}`} onClick={() => setHistoryProduct(p)} className="group grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-orange-400 hover:ring-2 hover:ring-orange-100 focus:outline-none focus:ring-2 focus:ring-orange-500">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="h-full w-full object-contain transition group-hover:scale-105"/> : <Package size={18} className="text-slate-300"/>}</button>
<b className="max-w-[190px] truncate">{p.name}
</b>
</div>
</td>
<td>{p.categoryName}
</td>
<td className="text-slate-500">{p.sku}
</td>
<td className="font-bold">{p.stock}
</td>
<td>{money(p.price)}
</td>
<td>
<span className={'rounded-full px-2.5 py-1 text-[10px] font-bold ' + (p.stock === 0 ? 'bg-red-50 text-red-600' : p.stock <= p.minimumStock ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-700')}>{p.stock === 0 ? 'Agotado' : p.stock <= p.minimumStock ? 'Stock bajo' : 'Disponible'}
</span>
</td>
<td>
<div className="flex gap-3">
<button title="Editar" className="text-slate-500 hover:text-orange-600" onClick={() => openEdit(p)}>
<Edit3 size={17}/>
</button>
<button className="text-orange-600 font-bold" onClick={() => { setQty('1'); setAdjust(p); }}>Stock</button>
<button className="text-red-400" title="Desactivar" onClick={() => { if (window.confirm('¿Desactivar ' + p.name + '?'))
    act(() => adminApi.delete('/admin/products/' + p.id), 'Producto desactivado'); }}>
<Trash2 size={17}/>
</button>
</div>
</td>
</tr>)}
</tbody>
</table>
</div>{!shown.length && <div className="text-center p-16">
<Package size={40} className="mx-auto text-slate-300"/>
<h3 className="text-lg font-bold mt-4">Aún no hay productos</h3>
<p className="text-sm text-slate-400 mt-2">Comienza agregando el primer artículo de tu ferretería.</p>
<button onClick={openNew} className="btn mt-5">Agregar producto</button>
</div>}
</div>
</>}{tab === 'Buscar producto' && <ProductFinder products={products} onEdit={openEdit} onStock={p => { setQty('1'); setAdjust(p); }} onHistory={setHistoryProduct} />}{tab === 'Resumen' && <AdminDashboard products={products} orders={orders} onOpenInventory={() => setTab('Inventario')} />}{tab === 'Registrar venta' && <QuickSale products={products} working={working} onSave={(payload) => act(() => adminApi.post('/admin/sales',payload), 'Venta registrada y stock actualizado')} /> }{tab === 'Pedidos' && <div className="bg-[#f6f4ef] rounded-2xl border border-slate-200 overflow-auto">
<div className="p-5 border-b border-slate-200"><h2 className="font-display text-2xl">Pedidos y verificación de Yape/Plin</h2><p className="text-sm text-slate-500">Una alerta significa que el cliente DECLARÓ haber pagado. Comprueba el ingreso en la aplicación oficial antes de confirmar.</p></div>
<div className="md:hidden divide-y divide-slate-200">{orders.map(o=><article key={o.id} className="p-4 space-y-3"><div className="flex justify-between gap-3"><strong>Pedido #{o.id}</strong><strong>{money(o.total)}</strong></div><p className="break-all text-sm text-slate-600">{o.customerEmail}</p><p className="text-sm font-semibold text-orange-700">{o.status==='PAYMENT_REVIEW'?'Pago por verificar':o.status==='PENDING_PAYMENT'?'Esperando aviso':o.status==='PAID'?'Pago comprobado':o.status==='COMPLETED'?'Entregado':o.status}</p><div className="text-sm">{o.products?.map(p=><p key={p.productId}>{p.productName} ×{p.quantity}</p>)}</div><button type="button" className="min-h-11 w-full rounded-lg border border-orange-300 font-semibold text-orange-700" onClick={()=>setDetailOrderId(o.id)}>Ver pedido y acciones</button></article>)}</div>
<table className="data-table hidden md:table w-full"><thead><tr>{['Pedido','Cliente','Estado','Productos','Código declarado','Total','Acciones'].map(h=><th key={h}>{h}</th>)}</tr></thead>
<tbody>{orders.map(o=><tr key={o.id} className={o.status==='PAYMENT_REVIEW'?'bg-amber-50':''}>
<td>#{o.id}</td><td>{o.customerEmail}</td>
<td>{o.status==='PAYMENT_REVIEW'?'Pago por verificar':o.status==='PENDING_PAYMENT'?'Esperando aviso':o.status==='PAID'?'Pago comprobado':o.status==='COMPLETED'?'Entregado':o.status==='REFUND_PENDING'?'Devolución pendiente':o.status==='REFUNDED'?'Dinero devuelto':o.status}</td>
<td>{o.products?.map(p=><div key={p.productId}>{p.productName} ×{p.quantity}</div>)}</td>
<td>{o.operationCode||'—'}</td><td>{money(o.total)} · {o.paymentMethod}</td>
<td><button type="button" className="rounded-xl border border-orange-200 px-4 py-2 font-bold text-orange-700 hover:bg-orange-50" onClick={()=>setDetailOrderId(o.id)}>Ver</button></td></tr>)}</tbody></table>{!orders.length&&<p className="p-12 text-center text-slate-500">Todavía no hay pedidos web.</p>}
</div>}

</main>
</div>{historyProduct && <ProductSalesHistory product={historyProduct} onClose={() => setHistoryProduct(null)} />} {detailOrderId !== null && (()=>{const o=orders.find(x=>x.id===detailOrderId);if(!o)return null;return <div role="presentation" className="fixed inset-0 z-[100] grid place-items-center bg-slate-900/60 p-4" onMouseDown={e=>{if(e.currentTarget===e.target)setDetailOrderId(null)}}>
<section role="dialog" aria-modal="true" aria-label={'Detalle del pedido '+o.id} className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#f6f4ef] shadow-2xl">
<div className="flex justify-between items-center bg-slate-900 p-6 text-white"><div><p className="text-xs tracking-widest font-semibold">FERRETERÍA GUILLERMO</p><h2 className="text-2xl font-bold mt-2">Pedido #{o.id}</h2></div><button type="button" aria-label="Cerrar detalle" className="text-2xl" onClick={()=>setDetailOrderId(null)}>×</button></div>
<div className="p-6 space-y-5 text-slate-900"><div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm"><div><p className="text-slate-500">Cliente</p><p className="font-bold break-words">{o.customerName||'—'}</p></div><div><p className="text-slate-500">Celular</p><p className="font-bold">{o.customerPhone||'No registrado'}</p></div><div><p className="text-slate-500">Correo</p><p className="font-bold break-all">{o.customerEmail||'—'}</p></div><div><p className="text-slate-500">Estado</p><p className="font-bold">{o.status==='PAYMENT_REVIEW'?'Pago por verificar':o.status==='PENDING_PAYMENT'?'Esperando aviso':o.status==='PAID'?'Pago comprobado':o.status==='COMPLETED'?'Entregado':o.status==='REFUND_PENDING'?'Devolución pendiente':o.status==='REFUNDED'?'Dinero devuelto':o.status}</p></div><div><p className="text-slate-500">Método de pago</p><p className="font-bold">{o.paymentMethod}</p></div><div><p className="text-slate-500">Código declarado</p><p className="font-bold">{o.operationCode||'—'}</p></div></div>
{o.rejectionReason && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{o.rejectionReason}</p>}
<div className="rounded-2xl bg-orange-50/70 p-4"><h3 className="font-bold mb-2">Productos</h3>{o.products?.map(p=><div key={p.productId} className="flex justify-between gap-3 text-sm py-1"><span>{p.productName} ×{p.quantity}</span><span className="font-semibold whitespace-nowrap">{money(Number(p.unitPrice)*p.quantity)}</span></div>)}<div className="border-t border-orange-200 mt-3 pt-3 font-bold flex justify-between"><span>Total</span><span>{money(o.total)}</span></div>{['PAID','COMPLETED','DELIVERED'].includes(o.status)&&<Link to={'/admin/boleta/'+o.id} className="inline-flex rounded-xl border border-emerald-200 px-4 py-2 font-semibold text-emerald-700">Ver boleta interna</Link>}</div>
{['PAYMENT_REVIEW','PAID','COMPLETED','DELIVERED'].includes(o.status)&&<BillingPanel orderId={o.id} admin refreshKey={o.status}/>}{o.status==='PAYMENT_REVIEW'&&<><p className="text-sm text-amber-800">El cliente declaró haber pagado. Comprueba el ingreso real en Yape o Plin antes de confirmar.</p><div className="flex flex-wrap gap-2"><button className="rounded-xl bg-green-700 text-white font-bold px-4 py-3" onClick={()=>{if(window.confirm('¿Comprobaste el dinero recibido en '+o.paymentMethod+'?'))act(()=>adminApi.post('/admin/orders/'+o.id+'/verify'),'Pago verificado: inventario descontado')}}>Confirmar pago verificado</button><button className="rounded-xl border border-red-300 text-red-700 font-bold px-4 py-3" onClick={()=>{if(window.confirm('¿Confirmaste que NO ingresó el dinero? Si hubo cobro, debes gestionar devolución.'))act(()=>adminApi.post('/admin/orders/'+o.id+'/reject'),'Aviso rechazado')}}>Rechazar aviso</button></div></>}
{o.status==='PAID'&&<button className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-3" onClick={()=>{if(window.confirm('¿Ya entregaste este pedido? El stock ya se descontó al confirmar el pago.'))act(()=>adminApi.post('/admin/orders/'+o.id+'/complete'),'Pedido entregado sin segundo descuento')}}>Marcar entregado</button>}
{o.status==='REFUND_PENDING'&&<div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-3"><p className="text-sm font-semibold text-red-800">Pago recibido sin stock disponible. Debes devolver el dinero por el medio que corresponda. La web no realiza devoluciones automáticas.</p><button type="button" className="rounded-lg bg-red-700 text-white font-bold px-4 py-3" onClick={()=>{if(window.confirm('¿Ya devolviste realmente el dinero al cliente? Esta acción solo registra la devolución, no la transfiere.'))act(()=>adminApi.post('/admin/orders/'+o.id+'/refund-complete'),'Devolución registrada')}}>Ya devolví el dinero</button></div>}
<button type="button" className="block w-full rounded-xl border border-slate-200 py-3 font-semibold" onClick={()=>setDetailOrderId(null)}>Cerrar</button></div></section></div>})()}{(modal || adjust) && <div className="fixed z-50 inset-0 bg-slate-900/50 grid place-items-center p-4" onMouseDown={e => { if (e.target === e.currentTarget)
    close(); }}>
<div className="bg-[#f6f4ef] rounded-2xl max-w-lg w-full p-7 max-h-[90vh] overflow-auto">
<div className="flex items-center justify-between">
<h2 className="font-display text-2xl font-bold">{adjust ? 'Actualizar stock' : editing ? 'Editar producto' : 'Agregar producto'}
</h2>
<button onClick={close}>
<X size={20}/>
</button>
</div>{adjust ? <div className="mt-6">
<p className="font-bold">{adjust.name}
</p>
<p className="text-sm text-slate-500 mt-1">Stock actual: {adjust.stock}
</p>
<label className="block mt-5 text-xs font-bold">Cantidad de unidades<input className="input mt-2" type="number" min="1" value={qty} onChange={e => setQty(e.target.value)}/>
</label>
<div className="flex gap-3 mt-6">
<button disabled={working} className="btn flex-1" onClick={() => act(() => adminApi.post('/admin/inventory/movements', { productId: adjust.id, type: 'IN', quantity: Number(qty), reason: 'Ingreso de mercadería' }), 'Stock ingresado')}>+ Entrada</button>
<button disabled={working} className="btn-light flex-1" onClick={() => act(() => adminApi.post('/admin/inventory/movements', { productId: adjust.id, type: 'OUT', quantity: Number(qty), reason: 'Ajuste por salida' }), 'Stock retirado')}>− Salida</button>
</div>
</div> : <form onSubmit={submit} className="mt-6 grid grid-cols-2 gap-4">
<label className="col-span-2 text-xs font-bold">Nombre del producto<input required className="input mt-2" value={form.name} onChange={e => set('name', e.target.value)}/>
</label>
<label className="text-xs font-bold">SKU / código<input required className="input mt-2" value={form.sku} onChange={e => set('sku', e.target.value)}/>
</label>
<label className="text-xs font-bold">Categoría<select required className="input mt-2" value={form.categoryId} onChange={e => set('categoryId', e.target.value)}>
<option value="">Selecciona</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}
</option>)}
</select>
</label>
<label className="text-xs font-bold">Precio (S/)<input required type="number" min="0" step="0.01" className="input mt-2" value={form.price} onChange={e => set('price', e.target.value)}/>
</label>
<label className="text-xs font-bold">Stock mínimo<input required type="number" min="0" className="input mt-2" value={form.minimumStock} onChange={e => set('minimumStock', e.target.value)}/>
</label>{!editing && <label className="col-span-2 text-xs font-bold">Stock inicial<input required type="number" min="0" className="input mt-2" value={form.initialStock} onChange={e => set('initialStock', e.target.value)}/>
</label>}
<label className="col-span-2 text-xs font-bold">Código de barras del fabricante (opcional)<input className="input mt-2" maxLength={80} value={form.barcode || ''} onChange={e => set('barcode', e.target.value)} placeholder="EAN, UPC u otro código del envase"/></label>
<label className="col-span-2 text-xs font-bold">URL de imagen (o ruta /images/...)<input className="input mt-2" value={form.imageUrl || ''} onChange={e => set('imageUrl', e.target.value)}/>
</label>
<label className="col-span-2 text-xs font-bold">Descripción<textarea className="input mt-2 min-h-20" value={form.description || ''} onChange={e => set('description', e.target.value)}/>
</label>
<button disabled={working} className="btn col-span-2">{working ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear producto'}
</button>
</form>}
</div>
</div>}
</div>; }
