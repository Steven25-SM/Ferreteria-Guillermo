import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { useAdminAuth } from '../components/AdminAuthContext';
import { getError } from '../lib/api';

export default function Auth({ admin = false, register = false }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone,setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const auth = useAuth();
  const { loginAdmin } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (admin) {
        await loginAdmin(email, password);
        navigate('/admin');
      } else {
        if (register) await auth.register(name, email, password, phone);
        else await auth.login(email, password);
        const destination = location.state?.from;
        navigate(typeof destination === 'string' && destination.startsWith('/') && !destination.startsWith('//') ? destination : '/');
      }
    } catch (ex) {
      setError(getError(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={admin ? 'grid min-h-screen place-items-center bg-slate-950 pegboard px-5 py-12' : 'grid min-h-[calc(100vh-72px)] lg:grid-cols-[1.05fr_1fr]'}>
      {!admin && <aside aria-hidden="true" className="relative hidden min-h-full overflow-hidden bg-[#142C43] bg-cover bg-center lg:block" style={{ backgroundImage: 'linear-gradient(180deg, rgba(10,28,45,.18) 0%, rgba(10,28,45,.76) 100%), url(/images/hero/tienda-login.webp)' }}><div className="absolute inset-x-0 bottom-0 p-10 xl:p-14 text-white"><span className="text-xs font-bold uppercase tracking-[.24em] text-orange-300">Ferretería Guillermo · Ate</span><h2 className="mt-4 max-w-xl font-display text-4xl font-extrabold leading-tight xl:text-5xl">Todo lo que necesitas para tus proyectos.</h2><p className="mt-4 max-w-md text-base leading-7 text-white/85">Atención cercana, productos para el hogar y la obra, y la confianza de tu ferretería de siempre.</p></div></aside>}
      <div className={admin ? 'contents' : 'flex items-center justify-center bg-paper px-5 py-12'}>
      <div className={'w-full max-w-[460px] rounded-xl bg-[#f6f4ef] p-7 md:p-10 ' + (admin ? 'border-t-4 border-orange-600 shadow-2xl' : 'border border-[var(--line)]')}>
        <img
          src="/logo-movil-guillermo.jpg"
          alt="Ferretería Guillermo"
          className={'h-24 w-auto object-contain ' + (admin ? '' : 'lg:hidden')}
        />

        <p className="text-label mt-6">
          {admin ? 'Acceso administrativo' : 'Bienvenido a Ferretería Guillermo'}
        </p>

        <h1 className="font-display h-page mt-2 text-slate-900">
          {admin ? 'Panel administrativo' : register ? 'Crear una cuenta' : 'Iniciar sesión'}
        </h1>

        <p className="text-[15px] text-slate-500 mt-3">
          {admin
            ? 'Acceso exclusivo para personal autorizado.'
            : 'Gestiona tus pedidos y encuentra productos para tus proyectos.'}
        </p>

        {admin && location.state?.sessionExpired && (
          <div role="alert" className="mt-6 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-900">
            La sesión administrativa terminó porque se reinició el servidor o venció tu acceso. Inicia sesión nuevamente.
          </div>
        )}

        {error && <div className="mt-6 text-sm rounded-lg border border-red-200 bg-red-50 text-red-800 p-3">{error}</div>}

        <form onSubmit={submit} className="space-y-5 mt-7">
          {register && (
            <label className="block text-sm font-semibold">
              Nombre completo
              <input className="input mt-2 font-normal" required value={name} onChange={e => setName(e.target.value)} />
            </label>
          )}

          {register && !admin && <label className="block text-sm font-semibold">Celular de contacto
            <input className="input mt-2 font-normal" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={9} pattern="9[0-9]{8}" title="Ingresa 9 dígitos, empezando por 9" placeholder="9XXXXXXXX" required value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,'').slice(0,9))}/>
          </label>}
          <label className="block text-sm font-semibold">
            Correo electrónico
            <input
              className="input mt-2 font-normal"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>

          <label className="block text-sm font-semibold">
            Contraseña
            <input
              className="input mt-2 font-normal"
              type="password"
              minLength={8}
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </label>

          <button disabled={busy} className="btn w-full !py-3.5 text-[15px]">
            {busy ? 'Procesando...' : register ? 'Crear cuenta' : 'Ingresar'}
          </button>
        </form>

        {!admin && (
          <p className="mt-6 text-sm text-slate-500 text-center">
            {register ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?'}{' '}
            <Link className="font-semibold text-orange-600 hover:text-orange-700 underline underline-offset-4" to={register ? '/login' : '/registro'} state={location.state}>
              {register ? 'Iniciar sesión' : 'Regístrate'}
            </Link>
          </p>
        )}
        <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm space-y-3">
          <Link className="block font-semibold text-orange-700 underline underline-offset-4" to={admin ? '/login' : '/admin/login'}>{admin ? 'Ingresar como cliente' : 'Iniciar sesión como administrador'}</Link>
          <Link className="block text-slate-600 underline underline-offset-4" to="/catalogo">Explorar catálogo sin cuenta</Link>
        </div>
      </div>
      </div>
    </div>
  );
}
