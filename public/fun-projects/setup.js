'use strict';
for (const dialog of document.querySelectorAll('[data-setup]')) {
 const project=dialog.dataset.setup;
 const form=dialog.querySelector('form');
 const results=dialog.querySelector('[data-setup-results]');
 const status=dialog.querySelector('[data-setup-status]');
 const downloads=[];
 function file(label,name,body,type){
  const anchor=document.createElement('a');
  anchor.className='project-download';
  anchor.textContent=label;anchor.download=name;
  anchor.href=URL.createObjectURL(new Blob([body],{type}));
  downloads.push(anchor.href);
  results.append(anchor);
 }
 function clear(){
  results.replaceChildren();
  for(const url of downloads)URL.revokeObjectURL(url);
  downloads.length=0;
 }
 function hex(bytes){return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');}
 const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
 const hash=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
 form.addEventListener('submit',async event=>{
  event.preventDefault();clear();
  const button=event.submitter;
  button.disabled=true;
  try{
   const url=new URL(form.elements.projectURL.value.trim());
   if(url.protocol!=='https:'||!/^\w+\.supabase\.co$/.test(url.hostname)||url.port||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('Enter your Supabase project URL.');
   const key=form.elements.publishableKey.value.trim();
   if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))throw Error('Use a Supabase publishable key, never a secret or service-role key.');
   const response=await fetch('downloads/'+project+'-setup.sql');
   if(!response.ok)throw Error('Setup SQL could not load.');
   let sql=await response.text();
   const id=crypto.randomUUID(), pairing=token(), verifier=await hash(pairing);
   let control;
   if(project==='relay'){
    control=token();
    sql+=`\nBEGIN;\nINSERT INTO relay_private.pairings(token_hash,workspace) VALUES ('${verifier}','${id}');\nINSERT INTO relay_private.mac_control(singleton,key_hash) VALUES(true,decode('${await hash(control)}','hex'));\nCOMMIT;\n`;
   }else{
    sql+=`\nINSERT INTO public.scriptorium_phone_grants(token_hash,owner_id) VALUES ('${verifier}','${id}');\n`;
   }
   const config=JSON.stringify({url:url.origin,publishableKey:key,token:pairing},null,2)+'\n';
   file('Download setup SQL',project+'-setup.sql',sql,'text/plain');
   file('Download connection.json','connection.json',config,'application/json');
   if(control)file('Download Mac switch key','mac-control.key',control,'text/plain');
   status.textContent='Run the generated SQL in your project. Keep the connection file and switch key private.';
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=false;}
 });
 dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{clear();form.reset();status.textContent='';});
}
for(const trigger of document.querySelectorAll('[data-open-setup]')){
 trigger.addEventListener('click',()=>document.querySelector('[data-setup="'+trigger.dataset.openSetup+'"]').showModal());
}
