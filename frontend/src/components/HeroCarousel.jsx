import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

// Cada diapositiva muestra tres productos reales del catálogo (fotos locales, nítidas y ligeras).
const P = '/images/products/';
const slides = [
  {
    eyebrow: 'Ferretería Guillermo',
    title: 'Todo para construir tus mejores proyectos.',
    description: 'Herramientas, materiales y accesorios para tus ideas. Descubre lo que tenemos para ti.',
    button: 'Ver catálogo',
    href: '/catalogo',
    images: [P + 'chapa2golpes-travex.jpg', P + 'interruptorBTICINO-simple.webp', P + 'pintura-spray-amarillo.jpg'],
  },
  {
    eyebrow: 'Pinturas en spray',
    title: 'Dale un nuevo acabado a tus proyectos.',
    description: 'Descubre nuestras pinturas en spray para trabajos y acabados.',
    button: 'Ver pinturas',
    href: '/catalogo?categoria=Pinturas',
    images: [P + 'pintura-spray-amarillo.jpg', P + 'pintura-spray-plomo.jpg', P + 'pintura-spray-negro.jpg'],
  },
  {
    eyebrow: 'Electricidad',
    title: 'Conecta tus proyectos con soluciones confiables.',
    description: 'Explora interruptores, tomacorrientes y accesorios eléctricos.',
    button: 'Ver electricidad',
    href: '/catalogo?categoria=Electricidad',
    images: [P + 'interruptorBTICINO-simple.webp', P + 'tomacorrienteCUBULL-triple.png', P + 'fg-enchufe-trifasico-3f-leviton.webp'],
  },
  {
    eyebrow: 'Seguridad',
    title: 'Protege lo que más importa.',
    description: 'Conoce nuestra selección de cerraduras y productos para el cuidado de tus espacios.',
    button: 'Explorar seguridad',
    href: '/catalogo?categoria=Seguridad',
    images: [P + 'chapa2golpes-forte.jpg', P + 'chapa3golpes-cantol.png', P + 'chapa2golpes-travex.jpg'],
  },
  {
    eyebrow: 'Atención en tienda',
    title: 'Encuentra fácil. Consulta por WhatsApp.',
    description: 'Arma tu lista desde la web y consulta disponibilidad por WhatsApp.',
    button: 'Ver catálogo',
    href: '/catalogo',
    images: [P + 'fg-union-universal-12-pavco-rosca.webp', P + 'cintamaskingTRUPER-18mmx50m.jpg', P + 'fg-preservante-madera-1lt-derquin.png'],
  },
];

// Foto de fondo del hero (HD, local pequeño). Coloca el archivo en frontend/public/images/hero/
const HERO_PHOTO = '/images/hero/tienda-hero.webp';

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActive(index => (index + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, [manual]);

  const move = change => {
    setActive(index => (index + change + slides.length) % slides.length);
    setManual(value => value + 1);
  };

  const slide = slides[active];
  const ghost = 'grid h-11 w-11 place-items-center rounded-lg border border-white/40 text-white transition-colors hover:bg-white/15';

  return (
    <section id="home-hero" aria-label="Destacados de Ferretería Guillermo" className="relative flex min-h-[540px] items-center overflow-hidden bg-steel pegboard md:min-h-[620px]">
      <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: 'url(' + HERO_PHOTO + ')' }} />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/20" />
      <div className="container-page relative py-16 md:py-24">
        <div key={active} className="hero-enter max-w-[640px]">
          <p className="text-label !text-orange-300">{slide.eyebrow}</p>
          <h1 className="font-display h-hero mt-4 text-white">{slide.title}</h1>
          <p className="lead mt-6 !text-slate-200">{slide.description}</p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link to={slide.href} className="btn !py-3.5 !px-7 text-[15px]">
              {slide.button} <ArrowRight size={18} />
            </Link>
            <div className="flex items-center gap-2" role="group" aria-label="Cambiar banner">
              <button type="button" onClick={() => move(-1)} aria-label="Banner anterior" className={ghost}>
                <ChevronLeft size={20} />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="Banner siguiente" className={ghost}>
                <ChevronRight size={20} />
              </button>
              <span className="ml-2 text-sm tabular-nums text-slate-300" aria-live="polite">{active + 1} / {slides.length}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
