import React, {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {Camera, Check, UserRound, Trash2} from 'lucide-react';
import {useAuth} from '../components/AuthContext';
import {getError} from '../lib/api';
import {prepareProfilePhoto} from '../lib/profilePhoto';

export default function CustomerProfile() {
  const {user,loading,updateProfile}=useAuth();
  const [name,setName]=useState(''), [email,setEmail]=useState(''), [phone,setPhone]=useState(''), [avatar,setAvatar]=useState('');
  const [busy,setBusy]=useState(false), [photoBusy,setPhotoBusy]=useState(false), [error,setError]=useState(''), [saved,setSaved]=useState(false);
  const fileInput=useRef(null);
  useEffect(()=>{setName(user?.name||'');setEmail(user?.email||'');setPhone(user?.phone||'');setAvatar(user?.avatarUrl||'');},[user]);
  async function choosePhoto(event) {
    const file=event.target.files?.[0]; event.target.value=''; if(!file)return;
    setError('');setSaved(false);setPhotoBusy(true);
    try{setAvatar(await prepareProfilePhoto(file));}catch(e){setError(e.message);}finally{setPhotoBusy(false);}
  }
  async function submit(event) {
    event.preventDefault();setBusy(true);setError('');setSaved(false);
    try{await updateProfile({name:name.trim(),email:email.trim(),phone,avatarUrl:avatar});setSaved(true);}catch(e){setError(getError(e));}finally{setBusy(false);}
  }
  return <main className="min-h-[75vh]">
    <div className="bg-steel pegboard"><div className="container-page py-10 md:py-14"><h1 className="font-display h-page text-white">Mi perfil</h1><p className="mt-3 text-slate-300">Tu foto, tus datos y tus pedidos en un solo lugar.</p></div></div>
    <div className="container-page py-8 md:py-12">
      {loading?<p>Cargando tu perfil…</p>:!user?<Link className="btn" to="/login" state={{from:'/perfil'}}>Inicia sesión</Link>:<div className="grid gap-6 lg:grid-cols-[280px_minmax(0,600px)]">
        <aside className="card self-start p-6 text-center border-t-4 border-orange-600">
          <div className="mx-auto h-32 w-32 overflow-hidden rounded-full border-4 border-orange-100 bg-slate-100 flex items-center justify-center">{avatar?<img src={avatar} alt="Vista previa de tu foto" className="h-full w-full object-cover"/>:<UserRound size={54} className="text-slate-400"/>}</div>
          <h2 className="mt-4 text-xl font-bold break-words">{name||user.name}</h2><p className="mt-1 text-sm text-slate-500">Cuenta de cliente</p>
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={choosePhoto} aria-label="Elegir foto de perfil"/>
          <button type="button" disabled={photoBusy} className="btn mt-5 w-full" onClick={()=>fileInput.current.click()}><Camera size={18}/>{photoBusy?'Preparando…':'Cambiar foto'}</button>
          {avatar&&<button type="button" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-red-700" onClick={()=>{setAvatar('');setSaved(false);}}><Trash2 size={16}/>Quitar foto</button>}
          <p className="mt-3 text-xs leading-5 text-slate-500">La foto se recorta al centro. Pulsa Guardar cambios para actualizar tu perfil.</p>
          <Link to="/mis-pedidos" className="mt-5 block border-t border-slate-200 pt-4 font-semibold text-orange-700">Ver mis pedidos</Link>
        </aside>
        <form onSubmit={submit} className="card p-6 md:p-8 space-y-5">
          <div><h2 className="text-2xl font-bold">Datos personales</h2><p className="mt-2 text-sm text-slate-500">Puedes actualizar tu nombre, correo y celular.</p></div>
          <label className="block text-sm font-semibold">Nombre completo<input required maxLength={100} autoComplete="name" className="input mt-2 font-normal" value={name} onChange={e=>{setName(e.target.value);setSaved(false);}}/></label>
          <label className="block text-sm font-semibold">Correo electrónico<input required type="email" maxLength={255} autoComplete="email" className="input mt-2 font-normal" value={email} onChange={e=>{setEmail(e.target.value);setSaved(false);}}/></label>
          <label className="block text-sm font-semibold">Celular de contacto<input required type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={9} pattern="9[0-9]{8}" title="Ingresa 9 dígitos empezando por 9" className="input mt-2 font-normal" value={phone} onChange={e=>{setPhone(e.target.value.replace(/\D/g,'').slice(0,9));setSaved(false);}}/></label>
          {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {saved&&<p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><Check size={18}/>Perfil actualizado. Tu foto y tus datos están guardados.</p>}
          <button className="btn w-full" disabled={busy||photoBusy||!name.trim()||!email.trim()||!/^9\d{8}$/.test(phone)}>{busy?'Guardando…':'Guardar cambios'}</button>
        </form>
      </div>}
    </div>
  </main>;
}
