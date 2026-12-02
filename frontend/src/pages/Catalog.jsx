import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { trackInteraction } from '../lib/interactions';
import { useAuth } from '../components/AuthContext';
import { ProductGrid, EmptyProducts } from '../components/ProductGrid';
export default function Catalog() { const { user } = useAuth(); const [params, setParams] = useSearchParams(); const [products, setProducts] = useState([]); const [categories, setCategories] = useState([]); const [search, setSearch] = useState(''); const [loading, setLoading] = useState(true); const category = params.get('categoria') || ''; useEffect(() => { Promise.all([api.get('/products'), api.get('/categories')]).then(([p, c]) => { setProducts(p.data); setCategories(c.data); }).catch(() => { }).finally(() => setLoading(false)); }, []); useEffect(() => { if (!user || search.trim().length < 2) return; const timer = setTimeout(() => trackInteraction('SEARCH', null, search.trim()), 900); return () => clearTimeout(timer); }, [search, user]); const visible = useMemo(() => products.filter(p => (!category || p.categoryName === category) && p.name.toLowerCase().includes(search.toLowerCase())), [category, search, products]);
const chip = on => 'px-4 py-2.5 rounded-lg text-sm font-medium text-left transition-colors lg:w-full ' + (on ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-200/70');
return <main>
<div className="bg-steel pegboard">
<div className="container-page py-10 md:py-14">
<h1 className="font-display h-page text-white">Catálogo</h1>
<p className="lead mt-3 !text-base !text-slate-300">Herramientas, materiales y accesorios para el hogar y la obra.</p>
</div>
</div>
<div className="container-page grid items-start gap-8 py-8 pb-20 md:py-10 md:pb-28 lg:grid-cols-[250px_1fr]">
<aside className="space-y-4 lg:sticky lg:top-24">
<label className="relative flex h-12 w-full items-center overflow-hidden rounded-lg border border-slate-400 bg-white transition-colors focus-within:border-orange-600 focus-within:ring-2 focus-within:ring-orange-600/20">
<Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
<input type="search" aria-label="Buscar productos" className="h-full w-full min-w-0 border-0 bg-transparent py-2 pr-4 pl-11 text-[15px] text-slate-800 outline-none placeholder:text-slate-400" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar productos..."/>
</label>
<div className="card flex flex-wrap gap-1 p-2 lg:flex-col">
<button onClick={() => setParams({})} className={chip(!category)}>Todos</button>{categories.map(c => <button key={c.id} onClick={() => setParams({ categoria: c.name })} className={chip(category === c.name)}>{c.name}</button>)}
</div>
</aside>
<div className="min-w-0">
<p className="border-b border-[var(--line)] pb-4 mb-6 text-sm text-slate-500">{loading ? 'Cargando productos...' : `${visible.length} productos`}</p>{visible.length ? <ProductGrid products={visible} cols="grid-cols-2 md:grid-cols-3"/> : <EmptyProducts title={search ? 'No encontramos coincidencias' : 'Aún no hay productos en el catálogo'} description={search ? 'Prueba con otro nombre o categoría.' : 'Los productos que registres en el panel administrativo aparecerán aquí automáticamente.'}/>}
</div>
</div>
</main>; }
