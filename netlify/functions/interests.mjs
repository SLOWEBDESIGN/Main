import { getStore } from '@netlify/blobs';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
export const PROJECTS=['relay','wrist-fidgets','scriptorium','waylight','yei','letter-war','florida-man','compare-prices','i95-admin','background-tab','street-to-seat','winter-snow','terminal-tree','read-along'];
export function createHandler(store){
 let keyPromise;
 async function key(){return keyPromise??=(async()=>{const fresh=randomBytes(32).toString('hex');await store.set('config/signing-key',fresh,{onlyIfNew:true});return store.get('config/signing-key');})();}
 return async req=>{
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(!['GET','POST'].includes(req.method))return reply({error:'Method not allowed'},405);
  if(req.method==='POST'&&req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Origin not allowed'},403);
  try{
   const secret=await key(); if(!secret)throw Error('Storage unavailable');
   const sign=s=>createHmac('sha256',secret).update(s).digest('hex');
   let token=req.headers.get('cookie')?.match(/(?:^|;\s*)slo_interest=([a-f0-9]+\.[a-f0-9]+)/)?.[1];
   let [id,sig]=token?.split('.')??[];
   if(!id||id.length!==32||!sig||sig.length!==64||!timingSafeEqual(Buffer.from(sig),Buffer.from(sign(id)))){id=randomBytes(16).toString('hex');token=id+'.'+sign(id);}
   headers['Set-Cookie']=`slo_interest=${token}; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict`;
   const visitor=sign('visitor:'+id);
   if(req.method==='POST'){
    if(Number(req.headers.get('content-length')||0)>1024)return reply({error:'Request too large'},413);
    const text=await req.text();if(text.length>1024)return reply({error:'Request too large'},413);
    let data;try{data=JSON.parse(text);}catch{return reply({error:'Invalid JSON'},400);}
    if(!PROJECTS.includes(data.project))return reply({error:'Unknown project'},400);
    // Immutable, uniquely keyed interest receipts. No read-modify-write counter.
    await store.set(`votes/${data.project}/${visitor}`,'1',{onlyIfNew:true});
   }
   const {blobs}=await store.list({prefix:'votes/'});const snapshot=Object.fromEntries(PROJECTS.map(p=>[p,{count:0,voted:false}]));
   for(const b of blobs){const [,p,v]=b.key.split('/');if(snapshot[p]){snapshot[p].count++;if(v===visitor)snapshot[p].voted=true;}}
   return reply(snapshot);
  }catch{return reply({error:'Counts temporarily unavailable'},503);}
 };
}
let handler;
export default req=>{handler??=createHandler(getStore({name:'slo-fun-interest-v1',consistency:'strong'}));return handler(req);};
export const config={path:'/api/interests'};
