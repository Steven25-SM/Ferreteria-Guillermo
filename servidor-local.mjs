import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory=path.dirname(fileURLToPath(import.meta.url));
const root=path.join(directory,'frontend','dist');
if(!fs.existsSync(path.join(root,'index.html'))) throw Error('Falta frontend/dist. Compila la web con npm run build -- --configLoader native.');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.wasm':'application/wasm','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
const loginAttempts=new Map();
const server=http.createServer((req,res)=>{
 if(req.url==='/api' || req.url.startsWith('/api/')) {
  if(Number(req.headers['content-length'])>8*1024*1024){res.writeHead(413,{'Content-Type':'application/json'});res.end(JSON.stringify({message:'El archivo o formulario supera el tamaño permitido.'}));return;}
  if(req.method==='POST' && /^\/api\/(admin-auth\/login|auth\/login|auth\/register)(\?|$)/.test(req.url)) {
   const ip=req.headers['cf-connecting-ip']||req.socket.remoteAddress;
   const now=Date.now();const previous=loginAttempts.get(ip);const entry=previous&&previous.until>now?previous:{count:0,until:now+5*60*1000};entry.count++;loginAttempts.set(ip,entry);
   if(entry.count>30){res.writeHead(429,{'Content-Type':'application/json','Retry-After':'300'});res.end(JSON.stringify({message:'Demasiados intentos. Espera unos minutos antes de volver a ingresar.'}));return;}
   if(loginAttempts.size>10000)for(const [key,value] of loginAttempts)if(value.until<now)loginAttempts.delete(key);
  }
  const proxy=http.request({host:'127.0.0.1',port:8080,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:8080'}},response=>{
   const headers={...response.headers};
   if(req.headers['x-forwarded-proto']==='https' && headers['set-cookie'])headers['set-cookie']=headers['set-cookie'].map(cookie=>/;\s*Secure(?:;|$)/i.test(cookie)?cookie:cookie+'; Secure');
   res.writeHead(response.statusCode,headers); response.pipe(res);
  });
  proxy.on('error',()=>{if(!res.headersSent){res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({message:'El servidor todavía no está disponible. Inicia el sistema local e inténtalo nuevamente.'}));}else res.destroy();});
  req.on('aborted',()=>proxy.destroy()); req.pipe(proxy); return;
 }
 if(!['GET','HEAD'].includes(req.method)) {res.writeHead(405);res.end();return;}
 let pathname;
 try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);res.end();return;}
 if(pathname.includes('\0')) {res.writeHead(400);res.end();return;}
 const selectedRoot=pathname.startsWith('/models/')?path.join(directory,'frontend','public'):root;
 let file=path.resolve(selectedRoot,'.'+pathname);
 if(file!==selectedRoot && !file.startsWith(selectedRoot+path.sep)) {res.writeHead(403);res.end();return;}
 let stat;try{stat=fs.statSync(file);}catch{}
 if(!stat?.isFile()) {
  if(path.extname(pathname)) {res.writeHead(404);res.end();return;}
  file=path.join(root,'index.html'); stat=fs.statSync(file);
 }
 res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
 if(req.method==='HEAD') res.end(); else fs.createReadStream(file).pipe(res);
});
server.listen(5173,'0.0.0.0',()=>console.log('Ferretería Guillermo: http://localhost:5173 · Sistema local listo.'));
