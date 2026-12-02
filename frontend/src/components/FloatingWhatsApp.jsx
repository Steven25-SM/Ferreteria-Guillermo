import React, { useState } from 'react';
import { openWhatsApp, whatsappReady } from '../lib/whatsapp';
export default function FloatingWhatsApp() {
  const [notice, setNotice] = useState(false);
  return <div className="fixed bottom-5 right-5 z-50 group flex items-center gap-3" role="complementary" aria-label="Contacto por WhatsApp">
    {notice && <span className="absolute bottom-full right-0 mb-3 w-[240px] rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white">Configura el número de WhatsApp para habilitar el contacto.</span>}
    <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 rounded-lg bg-white px-4 py-2 font-semibold text-sm text-slate-800 border border-slate-200 whitespace-nowrap">Consultas y dudas</span>
    <button type="button" aria-label="Consultas y dudas por WhatsApp" title="Consultas y dudas" className="h-14 w-14 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900" onClick={()=> { if (!openWhatsApp()) setNotice(true); }}>
      <img src="/whatsapp-logo-optimizado.webp" alt="WhatsApp" className="w-full h-full object-contain" />
    </button>
  </div>;
}
