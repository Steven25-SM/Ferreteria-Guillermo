import React from 'react';

/** Logotipo horizontal: emblema original + nombre en la tipografía de títulos. */
export default function Brand({ admin = false, inverted = false }) {
  return (
    <span className="inline-flex items-center gap-3 shrink-0" aria-label="Ferretería Guillermo">
      <img
        src="/logo-emblema.png"
        alt=""
        aria-hidden="true"
        className={'h-9 w-auto object-contain shrink-0 ' + (inverted ? 'rounded-md bg-white px-1.5 py-1 h-10' : '')}
      />
      <span className="flex flex-col min-w-0">
        <span className={'brand-word text-[22px] whitespace-nowrap ' + (inverted ? 'text-white' : 'text-slate-900')}>
          Ferretería{admin ? <br/> : ' '}<span className={inverted ? 'text-orange-200' : 'text-orange-600'}>Guillermo</span>
        </span>
        {admin && (
          <span className={'text-[11px] mt-1 font-medium ' + (inverted ? 'text-white/70' : 'text-slate-500')}>
            Administración
          </span>
        )}
      </span>
    </span>
  );
}
