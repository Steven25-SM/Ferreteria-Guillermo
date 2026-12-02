import {api} from './api';
import {adminApi} from './adminApi';
export async function downloadReceipt(orderId,admin=false){
  const path=`/${admin?'admin/':''}orders/${orderId}/billing/pdf`;
  if(window.AndroidReceipts?.downloadPdf){window.AndroidReceipts.downloadPdf('/api'+path,admin?sessionStorage.getItem('fg_admin_token')||'':'');return;}
  const {data}=await(admin?adminApi:api).get(path,{responseType:'blob'});
  const url=URL.createObjectURL(data);const link=document.createElement('a');link.href=url;link.download=`comprobante-${orderId}.pdf`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
