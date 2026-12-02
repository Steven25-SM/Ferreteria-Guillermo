import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { trackInteraction } from '../lib/interactions';
import { useAuth } from '../components/AuthContext';
import { ProductGrid } from '../components/ProductGrid';
import { Package, ArrowLeft, ShoppingBag } from 'lucide-react';

export default function Item() {
  const { user } = useAuth();
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [related, setRelated] = useState([]);

  useEffect(() => {
    let active = true;
    setP(null);
    setRelated([]);
    api.get('/products/' + id).then(r => {
      if (active) setP(r.data);
      if (user) trackInteraction('VIEW', Number(id)); // Solo analítica, no altera recomendaciones.
    }).catch(() => {});
    // Solo recomendaciones respaldadas por compras conjuntas y relación funcional.
    api.get('/products/' + id + '/also-bought')
      .then(r => { if (active) setRelated(r.data || []); })
      .catch(() => { if (active) setRelated([]); });
    return () => { active = false; };
  }, [id, user]);

  const add = () => {
    if (!p?.available) return;
    const cart = JSON.parse(localStorage.getItem('fgcart') || '[]');
    const existing = cart.find(x => x.id === p.id);
    if (existing) existing.quantity++;
    else cart.push({ id: p.id, name: p.name, price: p.price, imageUrl: p.imageUrl, quantity: 1 });
    localStorage.setItem('fgcart', JSON.stringify(cart));
    if (user) trackInteraction('CART_ADD', p.id);
    window.dispatchEvent(new Event('fg-cart'));
    alert('Producto agregado al carrito');
  };

  return <div className="container-page py-10 md:py-14">
    <Link className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-8" to="/catalogo">
      <ArrowLeft size={16}/> Volver al catálogo
    </Link>
    {p ? <>
      <div className="grid md:grid-cols-2 gap-8 md:gap-16 items-start">
        <div className="rounded-2xl border border-[var(--line)] bg-white aspect-square grid place-items-center overflow-hidden">
          {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="max-h-full max-w-full object-contain p-8"/>
            : <Package size={80} className="text-slate-300"/>}
        </div>
        <div className="rounded-2xl border border-[var(--line)] border-t-4 border-t-orange-600 bg-[#f6f4ef] p-6 md:p-9">
          <p className="text-label">{p.categoryName}</p>
          <h1 className="font-display h-page mt-3 text-slate-900">{p.name}</h1>
          <p className="font-display text-5xl mt-6 text-slate-900">S/ {Number(p.price).toFixed(2)}</p>
          <p className="mt-6 text-slate-600 leading-7 max-w-lg">{p.description || 'Consulta las características del producto antes de comprar.'}</p>
          <p className={'mt-6 inline-flex items-center gap-2 text-sm font-medium ' + (p.available ? 'text-emerald-700' : 'text-slate-500')}>
            <span className={'h-2 w-2 rounded-full ' + (p.available ? 'bg-emerald-600' : 'bg-slate-400')}/>
            {p.available ? 'Disponible para compra online' : 'Solo consulta en tienda (stock online limitado)'}
          </p>
          <div className="mt-8">
            <button className="btn w-full sm:w-auto !py-3.5 !px-7 text-[15px]" disabled={!p.available} onClick={add}>
              <ShoppingBag size={18}/> Agregar al carrito
            </button>
          </div>
        </div>
      </div>
      {related.length > 0 && <section className="mt-20 border-t border-slate-200 pt-12">
        <h2 className="font-display h-section text-slate-900">Otros clientes también compraron</h2>
        <p className="text-slate-500 mt-3 mb-8 max-w-2xl">Productos que se compraron junto con este artículo y que lo complementan para una misma tarea.</p>
        <ProductGrid products={related}/>
      </section>}
    </> : <p className="text-slate-500">Producto no encontrado.</p>}
  </div>;
}
