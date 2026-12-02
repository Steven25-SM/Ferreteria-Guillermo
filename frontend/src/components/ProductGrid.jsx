import React from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';

// `variant` se conserva por compatibilidad con las páginas existentes.
export function ProductGrid({ products, showPrices = true, cols = 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', reasons = {} }) {
  return <div className={'grid gap-4 md:gap-5 ' + cols}>
    {products.map(p => <Link
      to={'/producto/' + p.id}
      key={p.id}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-colors hover:border-orange-600"
    >
      <div className="relative w-full aspect-square overflow-hidden flex items-center justify-center bg-slate-50">
        {p.imageUrl
          ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="absolute inset-0 block w-full h-full object-contain object-center p-5 mix-blend-multiply" />
          : <Package className="text-slate-300" size={40} />}
      </div>
      <div className="flex flex-1 flex-col border-t-[3px] border-slate-900 px-4 pb-4 pt-3 transition-colors group-hover:border-orange-600">
      <p className="text-xs font-medium text-slate-500">{p.categoryName || 'Ferretería'}</p>
      {reasons[p.id]&&<p className="mt-2 rounded-md bg-orange-50 px-2 py-1.5 text-xs font-medium leading-5 text-orange-800">{reasons[p.id]}</p>}
      <h3 className="mt-1 text-[15px] font-semibold leading-snug text-slate-900 break-words">
        {p.name}
      </h3>
      {showPrices && <p className="font-display text-[26px] mt-auto pt-2 text-slate-900">
        S/ {Number(p.price).toFixed(2)}
      </p>}
      </div>
    </Link>)}
  </div>;
}

export function EmptyProducts({
  title = 'Aún no tenemos productos registrados',
  description = 'Pronto encontrarás aquí el catálogo de Ferretería Guillermo.',
}) {
  return <div className="rounded-xl p-12 flex flex-col items-center text-center gap-3 border border-dashed border-slate-300 bg-white">
    <div className="rounded-lg p-3 bg-slate-100">
      <Package className="text-slate-500" size={26} />
    </div>
    <h3 className="font-display text-2xl text-slate-900">{title}</h3>
    <p className="text-sm max-w-md text-slate-500">{description}</p>
  </div>;
}
