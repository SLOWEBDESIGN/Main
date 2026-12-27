'use strict';
(()=>{
 const $=s=>document.querySelector(s);
 const projects=[...document.querySelectorAll('article.project')];
 const position=$('.position');
 let active=-1,expanded,returnY=0;
 const isGrid=()=>active===-1;
 const variants=[...document.querySelectorAll('.yei .embed-window')];
 const modes=[...document.querySelectorAll('.format button')];
 const phones=matchMedia('(max-width:580px)');
 const studioName=window.SLO_PUBLIC_STUDIO_NAME||'SLO Web Design';
 // Keep the game loaded through phone rotations, including a landscape viewport.
 const phoneScreen=matchMedia('(max-width: 640px), (max-width: 1024px) and (max-height: 540px) and (orientation: landscape)');
 const phoneDevice=/iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent);
 const game=$('iframe[data-phone-src]');
 function previewMode(){
   if(game.parentElement.classList.contains('mobile-game')){
     game.contentDocument?.documentElement?.classList.toggle('slo-card',isGrid());
   }
 }
 game.addEventListener('load',previewMode);
 // Mirror the game's phone launcher. Keep enough room for both player badges,
 // the clock and Menu even in the smallest preview, scaling the whole board together.
 function fitGame(){
   const box=game.parentElement;
   if(!box.classList.contains('mobile-game')){
     game.removeAttribute('style');
     return;
   }
   const w=box.clientWidth,h=box.clientHeight;
   if(!w||!h)return;
   const width=Math.max(w,h),height=Math.min(w,h);
   const ratio=Math.min(1,width/710);
   game.style.width=width/ratio+'px';
   game.style.height=height/ratio+'px';
   game.style.transform='translate(-50%,-50%) rotate('+(h>w?90:0)+'deg) scale('+ratio+')';
 }
 new ResizeObserver(fitGame).observe(game.parentElement);
 const scale=new ResizeObserver(entries=>{
   for(const {target,contentRect} of entries)if(contentRect.width)target.style.setProperty('--ratio',contentRect.width/840);
 });
 const near=new IntersectionObserver(entries=>{
   for(const {isIntersecting,target} of entries)if(isIntersecting)load(target);
 },{rootMargin:'320px'});
 for(const article of projects){scale.observe(article.querySelector('.art'));near.observe(article)}
 function load(article){
   for(const frame of article.querySelectorAll('iframe')){
     if(frame.closest('[hidden]'))continue;
     let src=frame.dataset.src;
     if(frame.dataset.phoneSrc){
       const mobile=phoneDevice||phoneScreen.matches;
       if(mobile)src=frame.dataset.phoneSrc;
       frame.parentElement.classList.toggle('mobile-game',mobile);
       fitGame();
       previewMode();
     }
     if(article.dataset.id==='florida-man'&&phones.matches&&!isGrid())src='embeds/florida-mobile/index.html';
     if(frame.dataset.loaded!==src){
       frame.dataset.loaded=src;
       frame.contentWindow.location.replace(new URL(src,document.baseURI).href);
     }
   }
 }
 function version(i){
   modes.forEach((btn,n)=>{btn.setAttribute('aria-pressed',n===i);variants[n].hidden=n!==i});
   load($('.yei'));
 }
 modes.forEach((b,i)=>b.onclick=()=>version(i));
 function change(){
   const next=projects.findIndex(p=>p.dataset.id===location.hash.slice(1));
   if(expanded)zoom(expanded);
   if(isGrid()&&next>=0)returnY=scrollY;
   const old=active;active=next;
   history.scrollRestoration='manual';
   document.body.classList.toggle('detail',!isGrid());
   for(const [i,p] of projects.entries()){
     p.hidden=!isGrid()&&i!==active;
     p.querySelector('.stage').inert=isGrid();
     const link=p.querySelector('h2 a');
     if(isGrid())link.href='#'+p.dataset.id;else link.removeAttribute('href');
     if(p.hidden){
        if(p.querySelector('.scribe-live:not([hidden])'))p.querySelector('.library-back').click();
        p.querySelector('audio')?.pause();
     }
   }
   if(isGrid()){
     projects[old]?.querySelector('audio')?.pause();
     const recording=$('.scribe-live:not([hidden])');
     if(recording)$('.library-back').click();
     document.title='Fun Projects | '+studioName;
     if(old>=0){
       window.scrollTo(0,returnY);
       const link=projects[old].querySelector('h2 a');
       link.focus({preventScroll:true});
       if(returnY>0&&(link.getBoundingClientRect().top>innerHeight||link.getBoundingClientRect().bottom<0))projects[old].scrollIntoView({block:'center'});
     }
     if(variants[0].hidden){variants[0].hidden=false;variants[1].hidden=true}
     projects.forEach(p=>{if(p.getBoundingClientRect().top<innerHeight+320)load(p)});
     return;
   }
   const current=projects[active];
   position.innerHTML='<b>'+String(active+1).padStart(2,'0')+'</b> / '+projects.length;
   document.title=current.dataset.name+' | '+studioName;
   if(current=== $('.yei'))version(phones.matches?1:0);
   load(current);
   window.scrollTo(0,0);
   if(old===-1)$('.back').focus({preventScroll:true});
 }
 const go=i=>location.hash=projects[(i+projects.length)%projects.length].dataset.id;
 $('.next').onclick=()=>go(active+1);
 $('.prev').onclick=()=>go(active-1);
 $('.shuffle').onclick=()=>go(active+1+Math.floor(Math.random()*(projects.length-(isGrid()?0:1))));
 window.addEventListener('hashchange',change);
 phones.addEventListener('change',()=>{if(!isGrid())load(projects[active])});
 phoneScreen.addEventListener('change',()=>{
   if(game.dataset.loaded)load(game.closest('.project'));
 });
 function zoom(button){
   const stage=button.closest('.stage');
   const open=stage.classList.toggle('expanded');
   expanded=open?button:null;
   button.title=open?'Close expanded demo':'Expand demo';
   button.setAttribute('aria-label',button.title);
   button.querySelector('path').setAttribute('d',open?'M6 6l12 12M6 18 18 6':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
   for(const el of document.querySelectorAll('.mast,.toolbar,.project:not([hidden]) > :not(.art),footer'))el.inert=open;
   button.focus({preventScroll:true});
 }
 document.querySelectorAll('.expand').forEach(b=>b.onclick=()=>zoom(b));
 function escape(e){
   if(e.key!=='Escape')return;
   if(expanded) zoom(expanded);
   else if(!isGrid()&&!document.querySelector('dialog[open]'))location.hash='all';
 }
 window.addEventListener('keydown',escape);
 for(const f of document.querySelectorAll('iframe')){
   f.addEventListener('load',()=>{f.contentDocument?.addEventListener('keydown',escape)});
 }
 for(const box of document.querySelectorAll('.yei .embed-window')){
   const fit=()=>{
     const w=Number(box.dataset.nativeWidth),h=Number(box.dataset.nativeHeight);
     const scale=Math.min(box.clientWidth/w,box.clientHeight/h);
     box.querySelector('iframe').style.transform='scale('+scale+')';
   };
   new ResizeObserver(fit).observe(box);
 }
 const florida=$('.florida-paper');
 const ticket=florida.querySelector('iframe');
 function fitFlorida(){
   if(!florida.clientHeight)return;
   const scale=Math.min(1,florida.clientHeight/(phones.matches&&!isGrid()?706:642));
   ticket.style.width=100/scale+'%';
   ticket.style.height=100/scale+'%';
   ticket.style.transform='scale('+scale+')';
 }
 new ResizeObserver(fitFlorida).observe(florida);

 change();
 const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname)||location.protocol==='file:';
 const key='fun-projects-preview-votes';
 const buttons=[...document.querySelectorAll('button.like')];
 let pending=false;
 function render(data){
   for(const b of buttons){
     const entry=data[b.dataset.project];
     if(!entry)continue;
     const name=b.closest('article').dataset.name;
     b.setAttribute('aria-pressed',entry.voted);
     b.disabled=entry.voted;
     b.querySelector('span').textContent=entry.voted?'Liked':'Like';
     b.querySelector('b').textContent=entry.count;
     b.title=local?'Preview likes on this browser':'One like per browser';
     b.setAttribute('aria-label',(entry.voted?'Liked ':'Like ')+name+' · '+entry.count+' likes');
   }
 }
 function notify(b,text){
   const el=b.nextElementSibling;
   clearTimeout(el.timer);
   el.textContent=text;
   el.timer=setTimeout(()=>el.textContent='',2800);
 }
 async function sync(button){
   if(pending)return;
   pending=true;
   try{
     const project=button?.dataset.project;
     if(local){
       const likes=new Set(JSON.parse(localStorage.getItem(key)||'[]'));
       if(button){likes.add(project);localStorage.setItem(key,JSON.stringify([...likes]))}
       render(Object.fromEntries(projects.map(({dataset:{id}})=>[id,{count:+likes.has(id),voted:likes.has(id)}])));
     }else{
       const request=button?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project})}:{};
       const res=await fetch('/api/interests',{credentials:'same-origin',cache:'no-store',...request});
       if(!res.ok)throw Error();
       render(await res.json());
     }
     if(button){button.classList.add('anim');notify(button,local?'Liked on this browser':'Thanks for the like!')}
   }catch{
     if(button)notify(button,'Couldn’t save. Try again.');
     else buttons.forEach(b=>b.title='Like counts unavailable. Click to try again.');
   }finally{pending=false}
 }
 buttons.forEach(b=>b.onclick=()=>sync(b));
 window.addEventListener('storage',e=>{if(e.key===key)sync()});
 sync();
})();
