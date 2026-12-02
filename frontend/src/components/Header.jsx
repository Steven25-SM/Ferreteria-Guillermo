import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, UserRound, ChevronDown, LogOut, Package, Settings } from 'lucide-react';
import { useAuth } from './AuthContext';
import Brand from './Brand';

const linkBase = 'relative py-2 text-[15px] font-medium transition-colors ';
const navClass = ({ isActive }) => linkBase + (isActive ? 'text-white after:absolute after:inset-x-0 after:-bottom-[1px] after:h-0.5 after:bg-white' : 'text-white/85 hover:text-white');

export default function Header() {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { setAccountOpen(false); setOpen(false); }, [pathname]);

  return (
    <header data-site-header className="sticky top-0 z-40 border-b border-orange-700/40 bg-[#EA580C] text-white shadow-[0_4px_18px_rgba(124,45,18,.16)]">
      <div className="container-page h-[72px] flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center min-w-fit shrink-0" aria-label="Ir al inicio">
          <Brand inverted />
        </Link>

        <nav className="hidden md:flex items-center gap-9 h-full" aria-label="Principal">
          <NavLink to="/" end className={navClass}>Inicio</NavLink>
          <NavLink to="/catalogo" className={navClass}>Catálogo</NavLink>
          <a href="/#ventajas" className={linkBase + 'text-white/85 hover:text-white'}>Nosotros</a>
          <a href="/#contacto" className={linkBase + 'text-white/85 hover:text-white'}>Contacto</a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="relative">
              <button type="button" aria-label="Abrir menú de cuenta" aria-expanded={accountOpen} onClick={() => setAccountOpen(v => !v)} className="flex items-center gap-2 rounded-lg border border-white/35 py-1.5 pl-1.5 pr-3 text-white transition hover:bg-white/12">
                <span className="grid h-8 w-8 overflow-hidden place-items-center rounded-full bg-white/15 text-white">{user.avatarUrl?<img src={user.avatarUrl} alt="Tu foto de perfil" className="h-full w-full object-cover"/>:<UserRound size={18}/>}</span>
                <ChevronDown size={15}/>
              </button>
              {accountOpen && <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-[#f6f4ef] p-2 text-slate-800 shadow-xl">
                <div className="border-b border-slate-100 px-3 py-2 mb-1"><p className="text-sm font-semibold truncate">{user.name}</p><p className="text-xs text-slate-500 truncate">{user.email}</p></div>
                <Link to="/perfil" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/50"><Settings size={17}/> Perfil</Link>
                <Link to="/mis-pedidos" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/50"><Package size={17}/> Mis pedidos</Link>
                <button type="button" onClick={() => { setAccountOpen(false); logout(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-700 hover:bg-red-50"><LogOut size={17}/> Cerrar sesión</button>
              </div>}
            </div>
          ) : (
            <Link to="/login" className="px-3 py-2 text-[15px] font-semibold text-white/90 hover:text-white">Iniciar sesión</Link>
          )}
          <Link to="/carrito" className="grid h-10 w-10 place-items-center rounded-lg border border-white/40 text-white transition hover:bg-white/15" title="Lista de consulta" aria-label="Carrito">
            <ShoppingBag size={19} />
          </Link>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden grid h-10 w-10 place-items-center rounded-lg border border-white/40 text-white transition hover:bg-white/15"
          aria-label="Menú"
          aria-expanded={open}
        >
          {open ? <X size={20}/> : <Menu size={20}/>}
        </button>
      </div>

      {open && (
        <nav className="md:hidden border-t border-white/20 bg-[#C94B0B] px-5 py-4 flex flex-col text-[15px] font-semibold text-white [&>a]:py-3 [&>a]:border-b [&>a]:border-white/15 [&>button]:py-3 [&>button]:text-left" onClick={() => setOpen(false)}>
          <Link to="/">Inicio</Link>
          <Link to="/catalogo">Catálogo</Link>
          {user ? <><Link to="/perfil" className="flex items-center gap-3">{user.avatarUrl&&<img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover"/>}Mi perfil</Link><Link to="/mis-pedidos">Mis pedidos</Link><button className="text-left" onClick={logout}>Cerrar sesión</button></> : <Link to="/login">Iniciar sesión</Link>}
          <Link to="/carrito">Mi lista</Link>
        </nav>
      )}
    </header>
  );
}
