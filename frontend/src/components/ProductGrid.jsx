import React from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowUpRight } from 'lucide-react';

export function ProductGrid({ products, showPrices = true, variant = 'light' }) {
  const dark = variant === 'dark';
  const centered = products.length > 0 && products.length <= 3;
  const layout = centered
    ? 'flex flex-wrap justify-center gap-x-5 gap-y-9'
    : 'grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-9';

  return <div className={layout}>
    {products.map(p => <Link
      to={'/producto/' + p.id}
      key={p.id}
      className={`group block min-w-0 ${centered ? 'w-full max-w-[270px] md:max-w-[290px]' : ''}`}
    >
      <div className={`relative w-full aspect-square rounded-2xl overflow-hidden flex items-center justify-center border ${dark ? 'bg-[#203943] border-white/10' : 'bg-white border-orange-50'}`}>
        {p.imageUrl
          ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="absolute inset-0 block w-full h-full object-cover object-center group-hover:scale-[1.035] transition-transform duration-300" />
          : <Package className={dark ? 'text-white/35' : 'text-slate-300'} size={45} />}
      </div>
      <p className={`text-[11px] uppercase font-bold tracking-widest mt-4 ${dark ? 'text-slate-400' : 'text-slate-400'}`}>
        {p.categoryName || 'Ferretería'}
      </p>
      <div className="mt-1 flex gap-2 justify-between items-start">
        <h3 className={`font-display font-extrabold text-sm md:text-base tracking-tight break-words ${dark ? 'text-white group-hover:text-orange-300' : 'group-hover:text-teal'}`}>
          {p.name}
        </h3>
        <ArrowUpRight size={16} className={`opacity-0 group-hover:opacity-100 shrink-0 ${dark ? 'text-orange-300' : ''}`} />
      </div>
      {showPrices && <p className={`mt-2 font-bold ${dark ? 'text-orange-300' : 'text-teal'}`}>
        S/ {Number(p.price).toFixed(2)}
      </p>}
    </Link>)}
  </div>;
}

export function EmptyProducts({
  title = 'Aún no tenemos productos registrados',
  description = 'Pronto encontrarás aquí el catálogo de Ferretería Guillermo.',
  variant = 'light'
}) {
  const dark = variant === 'dark';
  return <div className={`rounded-2xl p-12 flex flex-col items-center text-center gap-3 border ${dark ? 'border-white/10 bg-[#203943] text-white' : 'border-dashed border-slate-200 bg-white'}`}>
    <div className={`rounded-full p-4 ${dark ? 'bg-white/10' : 'bg-slate-50'}`}>
      <Package className={dark ? 'text-slate-300' : 'text-slate-400'} size={28} />
    </div>
    <h3 className="font-display font-extrabold text-xl">{title}</h3>
    <p className={`text-sm max-w-md ${dark ? 'text-slate-300' : 'text-slate-500'}`}>{description}</p>
  </div>;
}
