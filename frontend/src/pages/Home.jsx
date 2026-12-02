import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, PackageCheck, ShieldCheck, Phone, Lightbulb } from 'lucide-react';
import { api } from '../lib/api';
import { ProductGrid, EmptyProducts } from '../components/ProductGrid';
import { useAuth } from '../components/AuthContext';
import HeroCarousel from '../components/HeroCarousel';

// Fotografías de categorías seleccionadas en Pexels (licencia gratuita).
// Se usan imágenes ambientales y de materiales, no fotografías de productos
// que puedan confundirse con los artículos reales del catálogo.
const categoryPhotos = {
  herramientas: 'https://images.pexels.com/photos/33074110/pexels-photo-33074110.jpeg?auto=compress&cs=tinysrgb&w=1200',
  electricidad: 'https://images.pexels.com/photos/5691590/pexels-photo-5691590.jpeg?auto=compress&cs=tinysrgb&w=1200',
  pinturas: 'https://images.pexels.com/photos/5641676/pexels-photo-5641676.jpeg?auto=compress&cs=tinysrgb&w=1200',
  construccion: 'https://images.pexels.com/photos/6473974/pexels-photo-6473974.jpeg?auto=compress&cs=tinysrgb&w=1200',
  plomeria: 'https://images.pexels.com/photos/39885416/pexels-photo-39885416.jpeg?auto=compress&cs=tinysrgb&w=1200',
  seguridad: 'https://images.pexels.com/photos/8466227/pexels-photo-8466227.jpeg?auto=compress&cs=tinysrgb&w=1200',
  limpieza: 'https://images.pexels.com/photos/6160301/pexels-photo-6160301.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'adhesivos y cintas': 'https://images.pexels.com/photos/3615727/pexels-photo-3615727.jpeg?auto=compress&cs=tinysrgb&w=1200',
  // Para control de plagas utilizamos una fotografía del artículo real que
  // ya existe en el catálogo, evitando mostrar una imagen genérica incorrecta.
  'control de plagas': '/images/products/pegamentopararatas-zorro.jpg',
  otros: '/images/hero/tienda-hero.webp',
};

const normalizeCategory = (value = '') => value
  .toString()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .toLowerCase();

function CategoryShowcase() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let live = true;
    api.get('/categories')
      .then(response => {
        if (live) setCategories(response.data || []);
      })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  return (
    <section className="section container-page" aria-label="Categorías de productos">
      <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-orange-700">Encuentra lo que necesitas</p>
          <h2 className="font-display h-section text-slate-900">¿Qué estás buscando hoy?</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-slate-600">
            Explora nuestras categorías y encuentra materiales, herramientas y accesorios para tus proyectos.
          </p>
        </div>
        <Link to="/catalogo" className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-orange-700 transition-colors hover:text-orange-800">
          Ver todo el catálogo <ArrowRight size={17} />
        </Link>
      </div>

      {categories.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {categories.map(category => {
            const key = normalizeCategory(category.name);
            const image = categoryPhotos[key] || categoryPhotos.herramientas;
            return (
              <Link
                key={category.id}
                to={'/catalogo?categoria=' + encodeURIComponent(category.name)}
                className="group relative block min-w-0 overflow-hidden rounded-2xl bg-slate-200 shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-orange-300"
                aria-label={'Ver categoría ' + category.name}
              >
                <div className="relative aspect-[5/4] overflow-hidden">
                  <img
                    src={image}
                    alt={'Fotografía de la categoría ' + category.name}
                    className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = '/images/hero/tienda-hero.webp';
                    }}
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:p-4">
                    <h3 className="min-w-0 text-base font-bold leading-tight text-white drop-shadow sm:text-lg">{category.name}</h3>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/95 text-slate-900 transition-colors group-hover:bg-orange-600 group-hover:text-white">
                      <ArrowRight size={16} />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-hidden="true">
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
            Las categorías estarán disponibles en unos momentos.
          </div>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [reasons,setReasons]=useState({}),[loadingRecommendations,setLoadingRecommendations]=useState(true),[recommendationDescription,setRecommendationDescription]=useState('Opciones disponibles para tus próximos proyectos.');

  useEffect(() => {
    let active=true;setLoadingRecommendations(true);
    api.get('/products/for-you')
      .then(({data})=>{if(!active)return;setFeatured(data.items.map(item=>item.product));setReasons(Object.fromEntries(data.items.map(item=>[item.product.id,item.reason])));setRecommendationDescription(data.description);})
      .catch(()=>{if(active){setFeatured([]);setRecommendationDescription('Consulta el catálogo para ver todos los productos disponibles.');}})
      .finally(()=>{if(active)setLoadingRecommendations(false);});
    return()=>{active=false;};
  }, [user]);

  return <>
    <HeroCarousel />
    <CategoryShowcase />

    <section className="section border-y border-[#e3e9f0] bg-[#f3f6fa]">
      <div className="container-page">
        <div className="mb-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-orange-700">Encuentra lo que necesitas</p>
            <h2 className="font-display h-section text-slate-900">Recomendados para ti</h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">{recommendationDescription}</p>
          </div>
          <Link to="/catalogo" className="inline-flex shrink-0 items-center gap-2 text-[15px] font-bold text-orange-700 transition-colors hover:text-orange-800">
            Ver catálogo <ArrowRight size={16} />
          </Link>
        </div>
        {loadingRecommendations?<div aria-label="Cargando recomendaciones" className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[1,2,3,4].map(n=><div key={n} className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="aspect-square bg-slate-200"/><div className="space-y-3 p-4"><div className="h-4 rounded bg-slate-200"/><div className="h-4 w-2/3 rounded bg-slate-200"/><div className="h-7 w-1/2 rounded bg-slate-200"/></div></div>)}</div>:featured.length ? (
          <ProductGrid products={featured} reasons={reasons} />
        ) : (
          <EmptyProducts
            title="Pronto habrá más opciones disponibles"
            description="Mientras tanto, revisa el catálogo completo o consulta con la ferretería."
          />
        )}
      </div>
    </section>

    <section id="ventajas" className="section container-page scroll-mt-20">
      <div className="grid divide-y divide-[var(--line)] border-y border-[var(--line)] md:grid-cols-3 md:divide-x md:divide-y-0">
        {[
          [PackageCheck, 'Compra con pago manual', 'Selecciona productos y paga por Yape o Plin; la tienda verificará la transferencia antes de la entrega.'],
          [ShieldCheck, 'Atención cercana', 'Te ayudamos a encontrar el producto adecuado para tus proyectos.'],
          [Lightbulb, 'Lo que realmente necesitas', 'Herramientas y materiales para el hogar, obra y mantenimiento.'],
        ].map(([Icon, title, description]) => (
          <div key={title} className="py-8 md:px-8 md:first:pl-0 md:last:pr-0">
            <div className="flex items-center gap-3 text-orange-700">
              <Icon size={26} />
              <h3 className="font-display text-[26px] text-slate-900">{title}</h3>
            </div>
            <p className="mt-3 text-[15px] leading-7 text-slate-600">{description}</p>
          </div>
        ))}
      </div>
    </section>

    <section id="contacto" className="scroll-mt-16 bg-steel pegboard py-16 md:py-20">
      <div className="container-page grid gap-10 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-orange-300">Estamos cerca de ti</p>
          <h2 className="font-display h-section text-white">Estamos para ayudarte.</h2>
          <p className="mt-4 max-w-md text-base leading-7 text-slate-300">Visítanos y consulta la disponibilidad de tus productos favoritos.</p>
        </div>
        <div className="space-y-4 text-[15px] text-slate-200 md:col-span-5">
          <p className="flex items-start gap-3"><MapPin size={20} className="mt-0.5 shrink-0 text-orange-300" /> Dirección del local: Av. Metropolitana - Las Brisas de Ate</p>
          <p className="flex items-start gap-3"><Phone size={20} className="mt-0.5 shrink-0 text-orange-300" /> Número de contacto: 943897483</p>
        </div>
      </div>
    </section>

    <footer className="border-t border-white/10 bg-slate-950 py-8 text-slate-300">
      <div className="container-page flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="brand-word text-xl text-white">Ferretería <span className="text-orange-400">Guillermo</span></p>
          <p className="mt-2 text-sm text-slate-400">Tu aliado para cada proyecto en Ate.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Enlaces del pie de página">
          <Link to="/" className="transition-colors hover:text-white">Inicio</Link>
          <Link to="/catalogo" className="transition-colors hover:text-white">Catálogo</Link>
          <a href="#ventajas" className="transition-colors hover:text-white">Nosotros</a>
          <a href="#contacto" className="transition-colors hover:text-white">Contacto</a>
        </nav>
        <p className="text-xs text-slate-500">© {new Date().getFullYear()} Ferretería Guillermo</p>
      </div>
    </footer>
  </>;
}
