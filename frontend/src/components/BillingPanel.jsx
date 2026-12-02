import React,{useEffect,useState} from 'react';
import {Download,Mail,Upload,FileText} from 'lucide-react';
import {api,getError} from '../lib/api';
import {adminApi} from '../lib/adminApi';
import {downloadReceipt} from '../lib/receiptDownload';
const labels={WAITING_DELIVERY:'Envío pendiente de entrega',WAITING_DOCUMENT:'Pendiente del comprobante emitido en SUNAT',PENDING_EMAIL_CONFIG:'La ferretería debe habilitar el envío por correo',QUEUED:'Correo en cola',SENDING:'Enviando correo',SENT:'Correo enviado',EMAIL_FAILED:'No se pudo enviar el correo'};
export default function BillingPanel({orderId,admin=false,refreshKey=''}){
  const [data,setData]=useState(null),[error,setError]=useState(''),[number,setNumber]=useState(''),[file,setFile]=useState(null),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false);
  const client=admin?adminApi:api;const base=`/${admin?'admin/':''}orders/${orderId}/billing`;
  const canAttach=!refreshKey||['PAID','COMPLETED','DELIVERED'].includes(refreshKey);
  useEffect(()=>{let active=true;const load=()=>client.get(base).then(r=>{if(active)setData(r.data)}).catch(e=>{if(active)setError(getError(e))});load();const timer=setInterval(load,15000);return()=>{active=false;clearInterval(timer)};},[orderId,admin,refreshKey]);
  async function upload(event){event.preventDefault();if(!file||!confirmed)return;setBusy(true);setError('');try{const form=new FormData();form.append('file',file);form.append('number',number);form.append('emittedInSunat','true');const {data}=await adminApi.post(base+'/pdf',form);setData(data);setFile(null);}catch(e){setError(getError(e))}finally{setBusy(false)}}
  async function download(){setError('');try{await downloadReceipt(orderId,admin)}catch(e){setError(getError(e))}}
  async function retry(){setBusy(true);setError('');try{const r=await adminApi.post(base+'/retry');setData(r.data)}catch(e){setError(getError(e))}finally{setBusy(false)}}
  return <section className="no-print rounded-xl border border-orange-200 bg-orange-50/40 p-4 md:p-5 space-y-4">
    <h3 className="flex items-center gap-2 text-lg font-bold"><FileText size={20}/>Boleta o factura del pedido</h3>
    {data?<><div className="grid gap-3 text-sm sm:grid-cols-2"><p><span className="block text-slate-500">Tipo</span><strong>{data.kind==='FACTURA'?'Factura':'Boleta'}</strong></p><p className="break-all"><span className="block text-slate-500">Correo para el comprobante</span><strong>{data.email}</strong></p><p><span className="block text-slate-500">Comprador</span>{data.buyerName}{data.buyerDocument&&` · ${data.buyerDocument}`}</p><p><span className="block text-slate-500">RUC del negocio informado</span>{data.issuerRuc}</p></div>
      <p className="flex items-start gap-2 text-sm text-slate-700"><Mail size={18} className="shrink-0"/>{labels[data.emailStatus]||'Comprobante pendiente'}</p>
      {data.documentNumber&&<p className="text-sm">Documento adjuntado: <strong>{data.documentNumber}</strong></p>}
      {data.hasPdf&&<button type="button" className="btn min-h-11" onClick={download}><Download size={18}/>Descargar comprobante PDF</button>}
      <p className="text-xs leading-5 text-slate-500">El PDF lo adjunta la ferretería después de emitirlo en el portal de SUNAT. El resumen interno de compra no lo reemplaza.</p>
      {admin&&<><p className="rounded-lg bg-white p-3 text-xs leading-5 text-slate-600">Nombre comercial: {data.issuerName}. El correo se envía cuando el pedido esté entregado y tenga un PDF adjunto. {data.emailConfigured?'El correo del negocio está habilitado.':'Falta configurar el correo SMTP del negocio; no se marcará como enviado mientras no se envíe.'}</p>
        {!canAttach&&<p className="text-sm text-orange-900">Primero verifica el pago para poder adjuntar el comprobante.</p>}
        {!data.sentAt&&canAttach&&<form onSubmit={upload} className="space-y-3 border-t border-orange-200 pt-4"><p className="text-sm font-bold">Adjuntar el documento emitido en SUNAT</p><label className="block text-sm">Serie y número<input className="input mt-1" required maxLength={40} placeholder="Ej.: E001-123" value={number} onChange={e=>setNumber(e.target.value)}/></label><label className="block text-sm">PDF del comprobante<input type="file" accept="application/pdf,.pdf" required className="mt-2 block w-full text-sm" onChange={e=>setFile(e.target.files?.[0]||null)}/></label><label className="flex gap-2 text-sm"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} className="mt-1"/><span>Confirmo que adjunto el documento emitido en el portal de SUNAT para este comprador.</span></label><button disabled={busy||!file||!confirmed} className="btn w-full"><Upload size={18}/>{busy?'Guardando…':'Guardar PDF y preparar envío'}</button></form>}
        {!data.sentAt&&data.hasPdf&&<button type="button" disabled={busy} className="min-h-11 font-semibold text-orange-700" onClick={retry}>Reintentar envío de correo</button>}
      </>}
    </>:<p className="text-sm text-slate-500">Consultando los datos del comprobante…</p>}
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  </section>;
}
