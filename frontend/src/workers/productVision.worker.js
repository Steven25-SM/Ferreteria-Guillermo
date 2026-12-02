import {pipeline, env} from '@huggingface/transformers';
env.allowLocalModels=true;
env.allowRemoteModels=false;
env.localModelPath='/models/';
env.backends.onnx.wasm.numThreads=1;
let extractorPromise;
let indexPromise;
const vectors=new Map();
const normalize=values=>{const norm=Math.hypot(...values)||1;return Array.from(values,v=>v/norm);};
self.onmessage=async event=>{
  const {id,image,products}=event.data;
  const progress=text=>self.postMessage({id,type:'progress',text});
  try{
    progress('Cargando el motor visual. La primera vez necesita descargar el modelo.');
    if(!extractorPromise) extractorPromise=pipeline('image-feature-extraction','Xenova/clip-vit-base-patch32',{
      device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress' && p.progress)progress(`Preparando visión: ${Math.round(p.progress)}%`);}
    }).catch(error=>{extractorPromise=null;throw error;});
    const extractor=await extractorPromise;
    if(!indexPromise) indexPromise=fetch('/visual-index.json').then(r=>{if(!r.ok)throw Error('No se pudo cargar el índice visual.');return r.json();}).then(index=>{for(const item of index.items)vectors.set(item.imageUrl,item.vector);});
    await indexPromise;
    progress('Comparando la imagen con el catálogo…');
    const query=normalize((await extractor(image)).data);
    const ranked=[];
    for(const product of products){
      if(!product.imageUrl)continue;
      let vector=vectors.get(product.imageUrl);
      if(!vector){
        try{vector=normalize((await extractor(new URL(product.imageUrl,self.location.origin).href)).data);vectors.set(product.imageUrl,vector);}catch{continue;}
      }
      if(vector.length!==query.length)continue;
      const score=vector.reduce((sum,value,n)=>sum+value*query[n],0);
      ranked.push({id:product.id,score});
    }
    ranked.sort((a,b)=>b.score-a.score);
    self.postMessage({id,type:'result',matches:ranked.slice(0,100)});
  }catch(error){self.postMessage({id,type:'error',message:'No se pudo analizar la foto. Comprueba tu conexión o busca por código. '+error.message});}
};
