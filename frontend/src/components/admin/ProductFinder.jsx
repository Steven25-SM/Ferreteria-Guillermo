import React,{useEffect,useRef,useState} from 'react';
import {Camera,ImagePlus,Search,ScanLine,X,Package,RefreshCw} from 'lucide-react';
import {adminApi} from '../../lib/adminApi';
import {getError} from '../../lib/api';
import {groupVisualResults} from '../../lib/productMatching';

export default function ProductFinder({products,onEdit,onStock,onHistory}){
  const [code,setCode]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('');
  const [matches,setMatches]=useState([]),[related,setRelated]=useState([]),[kind,setKind]=useState(''),[preview,setPreview]=useState(''),[scanning,setScanning]=useState(false);
  const [family,setFamily]=useState(''),[visualCandidates,setVisualCandidates]=useState([]),[visualCatalog,setVisualCatalog]=useState([]);
  const gallery=useRef(null),camera=useRef(null),barcodeFile=useRef(null),video=useRef(null),scanner=useRef(null),worker=useRef(null),job=useRef(0),previewUrl=useRef('');
  useEffect(()=>()=>{job.current++;scanner.current?.stop();worker.current?.terminate();if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);},[]);
  useEffect(()=>{
    if(!scanning)return;
    let cancelled=false;
    (async()=>{
      try{
        const {BrowserMultiFormatReader}=await import('@zxing/browser');
        if(!navigator.mediaDevices?.getUserMedia)throw Error('La cámara necesita una conexión HTTPS. También puedes subir una foto del código.');
        const controls=await new BrowserMultiFormatReader().decodeFromConstraints({video:{facingMode:{ideal:'environment'}}},video.current,(result)=>{
          if(result&&!cancelled){cancelled=true;scanner.current?.stop();setScanning(false);setCode(result.getText());lookup(result.getText());}
        });
        if(cancelled)controls.stop();else scanner.current=controls;
      }catch(e){setError(e.name==='NotAllowedError'?'No se autorizó la cámara. Puedes subir una imagen o escribir el código.':e.message);setScanning(false);}
    })();
    return()=>{cancelled=true;scanner.current?.stop();scanner.current=null;};
  },[scanning]);
  function normalizeCode(value){
    const input=value.trim();
    try{const url=new URL(input);const match=url.pathname.match(/^\/producto\/(\d+)\/?$/);if(match)return match[1];}catch{}
    return input;
  }
  async function lookup(value){
    const query=normalizeCode(value);if(!query)return;
    setBusy(true);setError('');setStatus('Consultando precio y existencias…');setKind('code');setMatches([]);setRelated([]);
    try{
      const {data}=await adminApi.get('/admin/products/lookup',{params:{code:query}});
      setMatches(data.matches||[]);setRelated(data.related||[]);
      setStatus(data.exact?'Coincidencia exacta por SKU, código o ID.':data.matches.length?'Resultados por nombre o código parcial.':'No hay un producto registrado con ese código. Puedes asociarlo desde Editar producto o buscar por foto.');
    }catch(e){setError(getError(e));setStatus('');}finally{setBusy(false);}
  }
  async function readBarcode(event){
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    setError('');setStatus('Leyendo el código de la imagen…');setBusy(true);
    const url=URL.createObjectURL(file);
    try{
      const {BrowserMultiFormatReader}=await import('@zxing/browser');
      const result=await new BrowserMultiFormatReader().decodeFromImageUrl(url);
      setCode(result.getText());await lookup(result.getText());
    }catch{setError('No se pudo leer un código. Fotografía las barras o el QR de frente, con buena luz, o escribe el SKU.');setStatus('');}
    finally{URL.revokeObjectURL(url);setBusy(false);}
  }
  async function photoSearch(event){
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    if(!file.type.startsWith('image/')||file.size>15*1024*1024){setError('Elige una foto o captura de hasta 15 MB.');return;}
    setVisualCandidates([]);setVisualCatalog([]);setFamily('');
    if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);
    previewUrl.current=URL.createObjectURL(file);setPreview(previewUrl.current);setMatches([]);setRelated([]);setError('');setBusy(true);setKind('photo');setStatus('Preparando la foto…');
    const id=++job.current;
    try{
      // Limit the query resolution before transferring it to the vision worker.
      const image=new Image();image.src=previewUrl.current;await image.decode();
      const scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.92));if(!blob)throw Error('No se pudo abrir la foto.');
      const {data:catalog}=await adminApi.get('/admin/products');
      if(id!==job.current)return;
      if(!worker.current)worker.current=new Worker(new URL('../../workers/productVision.worker.js',import.meta.url),{type:'module'});
      worker.current.onerror=()=>{if(id===job.current){setError('El motor visual no pudo iniciarse en este dispositivo. Puedes buscar por código.');setBusy(false);}};
      worker.current.onmessage=event=>{
        const response=event.data;if(response.id!==job.current)return;
        if(response.type==='progress'){setStatus(response.text);return;}
        if(response.type==='error'){setError(response.message);setStatus('');setBusy(false);return;}
        const scored=response.matches.map(match=>({...catalog.find(p=>p.id===match.id),similarity:match.score})).filter(p=>p.id);
        const grouped=groupVisualResults(scored,catalog);
        setVisualCandidates(scored);setVisualCatalog(catalog);setFamily(grouped.family);setMatches(grouped.matches);setRelated(grouped.related);
        setStatus(grouped.family?'Mostramos únicamente artículos del mismo tipo. Confirma la marca, presentación y SKU.':'No se pudo determinar el tipo con suficiente claridad. Selecciónalo abajo o busca por código.');setBusy(false);
      };
      worker.current.postMessage({id,image:blob,products:catalog.map(({id,imageUrl})=>({id,imageUrl}))});
    }catch(e){setError(e.response?getError(e):e.message);setBusy(false);setStatus('');}
  }
  function cancel(){job.current++;worker.current?.terminate();worker.current=null;setBusy(false);setStatus('Búsqueda cancelada.');}
  const card=p=><article key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex gap-3"><div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-slate-50 p-2">{p.imageUrl?<img src={p.imageUrl} alt={p.name} className="h-full w-full object-contain"/>:<Package/>}</div><div className="min-w-0"><h3 className="font-semibold leading-snug">{p.name}</h3><p className="mt-1 break-all text-xs text-slate-500">{p.sku}{p.barcode?` · ${p.barcode}`:''}</p><p className="mt-2 text-xl font-bold">S/ {Number(p.price).toFixed(2)}</p></div></div>
    <div className="mt-3 flex flex-wrap gap-2 text-sm"><span className={`rounded-lg px-3 py-1 ${p.stock>0?'bg-emerald-50 text-emerald-800':'bg-red-50 text-red-800'}`}>Stock: <strong>{p.stock}</strong></span>{p.active===false&&<span className="rounded-lg bg-slate-100 px-3 py-1">Inactivo</span>}{p.similarity!==undefined&&<span className="px-1 py-1 text-xs text-slate-500">Similitud visual: {Math.round(p.similarity*100)}%</span>}</div>
    <div className="mt-4 grid grid-cols-3 gap-2 text-sm"><button type="button" onClick={()=>onEdit(p)} className="min-h-11 rounded-lg border border-slate-300">Editar</button><button type="button" onClick={()=>onStock(p)} className="min-h-11 rounded-lg bg-orange-600 font-semibold text-white">Stock</button><button type="button" onClick={()=>onHistory(p)} className="min-h-11 rounded-lg border border-slate-300">Historial</button></div>
  </article>;
  return <div className="space-y-6">
    <section className="card space-y-5 p-5 md:p-7">
      <div><h2 className="font-display text-2xl">Encuentra un producto</h2><p className="mt-2 text-sm text-slate-500">Consulta existencias, precio y alternativas por código o por una foto del artículo.</p></div>
      <form onSubmit={e=>{e.preventDefault();lookup(code);}} className="flex flex-col gap-3 sm:flex-row"><label className="flex-1 text-sm font-semibold">SKU, código de barras o nombre<input className="input mt-2" value={code} maxLength={200} onChange={e=>setCode(e.target.value)} placeholder="Ej.: DEMO-0012"/></label><button disabled={busy||!code.trim()} className="btn self-end min-h-11 w-full sm:w-auto"><Search size={18}/>Buscar</button></form>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button type="button" disabled={busy} onClick={()=>camera.current.click()} className="btn min-h-12"><Camera size={18}/>Tomar foto</button>
        <button type="button" disabled={busy} onClick={()=>gallery.current.click()} className="btn-light min-h-12"><ImagePlus size={18}/>Subir foto o captura</button>
        <button type="button" disabled={busy} onClick={()=>{setError('');setScanning(true);}} className="btn-light min-h-12"><ScanLine size={18}/>Escanear código</button>
        <button type="button" disabled={busy} onClick={()=>barcodeFile.current.click()} className="btn-light min-h-12"><ImagePlus size={18}/>Foto de un código</button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={photoSearch} aria-label="Tomar foto del producto"/>
      <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={photoSearch} aria-label="Subir foto del producto"/>
      <input ref={barcodeFile} type="file" accept="image/*" className="hidden" onChange={readBarcode} aria-label="Subir imagen de código"/>
      <p className="text-xs leading-5 text-slate-500">La búsqueda visual se procesa en tu dispositivo. El primer análisis descarga unos 115 MB; después el navegador puede reutilizarlos. Las imágenes parecidas no confirman que sea el mismo artículo. Para un resultado exacto, usa un SKU o código registrado.</p>
      {preview&&kind==='photo'&&<img src={preview} alt="Foto que estás consultando" className="h-36 w-36 rounded-xl border border-slate-200 object-contain bg-white"/>}
      {kind==='photo'&&visualCatalog.length>0&&!busy&&<label className="block text-sm font-semibold">Tipo de producto<select className="input mt-2 max-w-sm" value={family} onChange={event=>{const grouped=groupVisualResults(visualCandidates,visualCatalog,event.target.value);setFamily(grouped.family);setMatches(grouped.matches);setRelated(grouped.related);}}><option value="">Selecciona el tipo</option>{[...new Map(visualCatalog.map(p=>[p.familyId,p.familyName])).entries()].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><span className="mt-2 block text-xs font-normal text-slate-500">Solo verás productos de este tipo. Puedes corregirlo si la foto no es clara.</span></label>}
      {status&&<p role="status" className="rounded-lg bg-orange-50 p-3 text-sm text-orange-900">{busy&&<RefreshCw size={16} className="mr-2 inline animate-spin"/>}{status}</p>}
      {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {busy&&kind==='photo'&&<button type="button" className="min-h-11 text-sm font-semibold text-slate-600" onClick={cancel}>Cancelar análisis</button>}
    </section>
    {matches.length>0&&<section><h2 className="mb-4 text-xl font-bold">{kind==='photo'?'Productos visualmente parecidos':'Resultados del catálogo'}</h2><div className="grid gap-4 lg:grid-cols-2">{matches.map(card)}</div></section>}
    {related.length>0&&<section><h2 className="mb-4 text-xl font-bold">Más opciones del mismo tipo</h2><div className="grid gap-4 lg:grid-cols-2">{related.map(card)}</div></section>}
    {scanning&&<div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/80 p-4"><section role="dialog" aria-modal="true" aria-label="Escanear código" className="w-full max-w-lg rounded-2xl bg-white p-5"><div className="mb-4 flex justify-between gap-4"><h2 className="text-xl font-bold">Escanea las barras o el QR</h2><button type="button" aria-label="Cerrar escáner" onClick={()=>setScanning(false)}><X/></button></div><video ref={video} muted playsInline className="aspect-square w-full rounded-xl bg-slate-900 object-cover"/><p className="mt-3 text-sm text-slate-500">Enfoca el código de frente. También puedes subir una captura o escribirlo.</p></section></div>}
  </div>;
}
