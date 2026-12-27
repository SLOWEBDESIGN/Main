'use strict';
const snow = document.querySelector('.snow-preview');
if (snow) {
 const canvas = snow.querySelector('.flakes');
 const context = canvas.getContext('2d');
 const toggle = snow.querySelector('[data-snow-toggle]');
 const level = snow.querySelector('[data-snow-level]');
 let flakes = [], animation = 0, previous = 0;
 let ledges = [];
 // Ported from Snowfall.swift: density, depth-based speed, size and opacity.
 function makeFlake(prefill) {
  const depth = Math.random();
  return {x:Math.random()*canvas.width, y:prefill ? Math.random()*canvas.height : -8,
   speed:29+depth*62+(Math.random()*18-9), radius:(3+depth*depth*10+Math.random()*1.4)/2,
   opacity:.35+depth*.53, phase:Math.random()*Math.PI*2};
 }
 function resize() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  const scene = canvas.getBoundingClientRect();
  ledges = [...snow.querySelectorAll('[data-snow-ledge]')].map(element => {
   const bounds = element.getBoundingClientRect();
   return {x:bounds.left-scene.left+5,y:bounds.top-scene.top+1,width:bounds.width-10,bank:Array(42).fill(2)};
  });
  ledges.push({x:0,y:canvas.height,width:canvas.width,bank:Array.from({length:42},(_,i)=>5+3*Math.sin(i*.6))});
  const count = Math.max(12, Math.min(640, Math.floor(canvas.width*canvas.height*[104,215,360][+level.value]/420000)));
  flakes = Array.from({length:count}, () => makeFlake(true));
 }
 function draw(now) {
  const seconds = previous ? Math.min(.04,(now-previous)/1000) : 0;
  previous = now;
  context.clearRect(0,0,canvas.width,canvas.height);
  for (const [i, flake] of flakes.entries()) {
   const oldY = flake.y;
   flake.y += flake.speed * seconds;
   flake.x = (flake.x + Math.sin(now/900+flake.phase)*13*seconds + canvas.width) % canvas.width;
   const ledge = ledges.find(edge=>flake.x>=edge.x && flake.x<edge.x+edge.width && oldY<=edge.y && flake.y>edge.y);
   if (ledge) {
    const {bank} = ledge;
    const bin = Math.min(bank.length-1, Math.floor((flake.x-ledge.x)/ledge.width*bank.length));
    for (let offset=-2;offset<=2;offset++) {
     const cell=bin+offset;
     if(cell>=0&&cell<bank.length)bank[cell]=Math.min(14,bank[cell]+(3-Math.abs(offset))*.9);
    }
    flakes[i] = makeFlake(false);
    continue;
   }
   if (flake.y > canvas.height+8) { flakes[i] = makeFlake(false); continue; }
   context.fillStyle = `rgba(238,248,255,${flake.opacity})`;
   context.beginPath();
   context.arc(flake.x,flake.y,flake.radius,0,Math.PI*2);
   context.fill();
  }
  for(const {x,y,width,bank} of ledges){
   context.beginPath();
   context.moveTo(x,y);
   bank.forEach((height,i)=>context.lineTo(x+i*width/(bank.length-1),y-height));
   context.lineTo(x+width,y);
   context.fillStyle='#f0f8ff';
   context.fill();
  }
  animation = requestAnimationFrame(draw);
 }
 function stop() {
  cancelAnimationFrame(animation);
  animation = 0;
  previous = 0;
  snow.classList.remove("is-snowing");
  context.clearRect(0,0,canvas.width,canvas.height);
  toggle.textContent = 'Start Snow';
 }
 toggle.addEventListener('click', () => {
  if (animation) { stop(); return; }
  resize();
  if (!canvas.width || !canvas.height) return;
  toggle.textContent = 'Stop Snow';
  snow.classList.add('is-snowing');
  animation = requestAnimationFrame(draw);
 });
 level.addEventListener('change', () => { if (animation) resize(); });
 new ResizeObserver(() => { if (animation) resize(); }).observe(canvas);
 new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && animation) stop(); }).observe(snow);
}



const readPreview = document.querySelector('.read-preview');
if (readPreview) {
 const audio = readPreview.querySelector('audio');
 const list = readPreview.querySelector('ol');
 const play = readPreview.querySelector('[data-read-play]');
 const progress = readPreview.querySelector('[data-read-progress]');
 const follow = readPreview.querySelector('[data-read-follow]');
 const status = readPreview.querySelector('.read-status');
 let paragraphs = [], lines = [];
 const timeLabel = time => Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');
 function updateReader() {
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  progress.max = duration || 1;
  progress.value = audio.currentTime;
  readPreview.querySelector('[data-read-time]').textContent = timeLabel(audio.currentTime);
  readPreview.querySelector('[data-read-duration]').textContent = timeLabel(duration);
  if (follow.getAttribute('aria-pressed') === 'true') {
   // TimedTranscript.seek uses the latest cue at or before playback.
   // This sample supplies sentence boundaries rather than Spotify's word cues.
   const current = paragraphs.findLastIndex(paragraph=>paragraph.time<=audio.currentTime);
   lines.forEach((line,index)=>{
     if(index===current&&line.getAttribute('aria-current')!=='true')
       list.scrollTop=line.offsetTop-list.offsetTop;
     line.setAttribute('aria-current',String(index===current));
   });
  }
 }
 fetch(new URL('assets/read-along-sample.json',document.baseURI)).then(response=>{
  if(!response.ok)throw Error();
  return response.json();
 }).then(sample=>{
  paragraphs = sample.paragraphs;
  lines = paragraphs.map(paragraph=>{
   const line = document.createElement('li');
   const jump=document.createElement('button');
   jump.textContent=paragraph.words.join(' ');
   jump.onclick=()=>{audio.currentTime=paragraph.time;updateReader()};
   line.append(jump);
   return line;
  });
  list.replaceChildren(...lines);
  updateReader();
 }).catch(()=>{status.textContent='Sample transcript unavailable';});
 play.addEventListener('click',async()=>{
  if (!audio.paused) { audio.pause(); return; }
  try { if(audio.ended)audio.currentTime=0; await audio.play(); }
  catch {status.textContent='Sample audio could not play';}
 });
 audio.addEventListener('play',()=>{play.textContent='PAUSE';status.textContent='Sample playing';});
 audio.addEventListener('pause',()=>{play.textContent='PLAY';status.textContent=audio.ended?'Sample finished':'Sample paused';});
 for (const event of ['timeupdate','seeked','loadedmetadata']) audio.addEventListener(event,updateReader);
 progress.addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(progress.value);});
 readPreview.querySelectorAll('[data-read-seek]').forEach(button=>button.addEventListener('click',()=>{audio.currentTime=Math.max(0,audio.currentTime+Number(button.dataset.readSeek));}));
 follow.addEventListener('click',()=>{
  const enabled = follow.getAttribute('aria-pressed')!=='true';
  follow.setAttribute('aria-pressed',String(enabled));
  follow.textContent=enabled?'FOLLOW ON':'FOLLOW OFF';
  updateReader();
 });
 readPreview.querySelector('[data-read-font]').addEventListener('input',event=>list.style.fontSize=event.target.value+'px');
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&!audio.paused)audio.pause();}).observe(readPreview);
}


// Original sample geometry for the gallery, separate from the embedded quote preview.
(()=>{
 const surface=document.querySelector('.model-study canvas'),ctx=surface.getContext('2d');
 let yaw=-.59, tilt=.52,drag;
 function render(){
   const faces=[];
   const project=([x,y,z])=>{
     const u=x*Math.cos(yaw)-z*Math.sin(yaw),v=x*Math.sin(yaw)+z*Math.cos(yaw);
     return [360+u*2.6,327+(y*Math.cos(tilt)-v*Math.sin(tilt))*2.6,v*Math.cos(tilt)+y*Math.sin(tilt)];
   };
   function slab(origin,axisX,axisY,axisZ,w,h,holes){
     const pos=(x,y,z)=>project(origin.map((v,i)=>v+x*axisX[i]+y*axisY[i]+z*axisZ[i]));
     function face(coords,c,side=false){
       const points=coords.map(p=>pos(...p));
       const avg=points.reduce((n,p)=>n+p[2],0)/points.length;
       const loops=side?[]:holes.map(([x,y])=>Array.from({length:40},(_,i)=>pos(x+11*Math.cos(i*Math.PI/20),y+11*Math.sin(i*Math.PI/20),coords[0][2])));
       faces.push({points,c,depth:avg,loops});
     }
     for(const d of [0,15]) face([[0,0,d],[w,0,d],[w,h,d],[0,h,d]],d?'#629ae4':'#85bbff');
     for(const x of [0,w])face([[x,0,0],[x,0,15],[x,h,15],[x,h,0]],'#2860ac',true);
     for(const y of [0,h])face([[0,y,0],[w,y,0],[w,y,15],[0,y,15]],'#4076c6',true);
   }
   slab([-81,51,-65],[1,0,0],[0,0,1],[0,1,0],162,130,[[36,92],[126,92]]);
   slab([-81,-80,-65],[1,0,0],[0,1,0],[0,0,1],162,131,[[36,32],[126,32],[81,88]]);
   ctx.clearRect(0,0,720,640);
   ctx.lineJoin='round';ctx.lineWidth=2;
   for(const {points,c,loops} of faces.sort((a,b)=>a.depth-b.depth)){
     function path(coordinates){
       ctx.moveTo(coordinates[0][0],coordinates[0][1]);
       for(const [x,y] of coordinates)ctx.lineTo(x,y);
       ctx.closePath();
     }
     ctx.beginPath();path(points);for(const loop of loops)path(loop);
     ctx.fillStyle=c;ctx.fill('evenodd');ctx.strokeStyle='#194b8d';ctx.stroke();
   }
 }
 surface.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,tilt];surface.setPointerCapture(e.pointerId)};
 surface.onpointermove=e=>{
   if(!drag)return;
   yaw=drag[2]+(e.clientX-drag[0])*.013;tilt=Math.max(-1.2,Math.min(1.2,drag[3]+(e.clientY-drag[1])*.01));render();
 };
 surface.onlostpointercapture=()=>drag=null;
 surface.onkeydown=e=>{
   if(!e.key.startsWith('Arrow'))return;
   e.preventDefault();yaw+=['ArrowLeft','ArrowUp'].includes(e.key)?-.2:.2;render();
 };
 render();
})();

// SwiftUI artwork is built offscreen. Only sample values live in the web controls.
(()=>{
 const panel=document.querySelector('.relay-demo');
 const $=s=>panel.querySelector(s);
 const msg=$('textarea'),receipt=$('.relay-receipt'),out=$('output'),halo=$('.halo-wheel');
 let attachment='',sent='',inboxOpen=false;
 const menu=[...panel.querySelectorAll('.relay-menu button')];
 function switchMode(open){
   halo.hidden=!open;
   menu.forEach((button,i)=>button.setAttribute('aria-pressed',i===+open));
   out.textContent=open?'Audio Halo · Visual preview':'Local demo';
 }
 menu.forEach((button,i)=>button.onclick=()=>switchMode(i===1));
 $('.r-audio').onclick=()=>switchMode(halo.hidden);
 function display(text,photo=false){
   msg.hidden=!!text||photo;receipt.hidden=!msg.hidden;receipt.textContent=text;
   if(photo){
     const image=document.createElement('img');image.src='assets/read-along-icon.png';image.alt='Sample image';receipt.append(image);
   }
 }
 $('.r-paste').onclick=()=>{attachment='';inboxOpen=false;display('');msg.value='The tide comes in at six.';out.textContent='Sample pasted'};
 $('.r-image').onclick=()=>{inboxOpen=false;attachment=attachment==='image'?'':'image';display('',!!attachment);out.textContent=attachment?'Image attached':'Image removed'};
 $('.r-files').onclick=()=>{inboxOpen=false;attachment=attachment==='notes.txt'?'':'notes.txt';display(attachment);out.textContent=attachment?'Sample file attached':'File removed'};
 $('.r-season').onclick=()=>location.hash='winter-snow';
 $('.r-media').onclick=()=>switchMode(halo.hidden);
 $('.r-inbox').onclick=()=>{
   inboxOpen=!inboxOpen;
   if(inboxOpen)display(sent==='image'?'':sent||'Inbox empty',sent==='image');
   else display(attachment==='image'?'':attachment,attachment==='image');
   out.textContent=inboxOpen?'Sample inbox':'Quick Send';
 };
 $('.r-send').onclick=()=>{
   if(inboxOpen){$('.r-inbox').click();return}
   if(!attachment&&!msg.value.trim()){msg.focus();out.textContent='Type a sample note first';return}
   sent=attachment||msg.value.trim();attachment='';msg.value='';display('');
   out.textContent='Sent locally · Open Inbox';
 };
 msg.onkeydown=e=>{if(e.key==='Enter'&&!e.altKey){e.preventDefault();$('.r-send').click()}};
 const eq=$('.eq'),channels=$('.channels');
 function slider(name,container,min,max,value){
   const label=document.createElement('label'),input=document.createElement('input');
   input.type='range';input.min=min;input.max=max;input.defaultValue=value;
   label.append(name,input);container.append(label);
   input.oninput=()=>out.textContent=name+' · '+input.value+(container===eq?' dB':'');
   return label;
 }
 ['31','62','125','250','500','1k','2k','4k','8k','16k'].forEach((name,i)=>{
   const angle=(28+i*124/9)*Math.PI/180;
   const label=slider(name,eq,-12,12,0);
   label.style.left=(50+Math.cos(angle)*267/6.8)+'%';
   label.style.top=(50+Math.sin(angle)*267/6.8)+'%';
 });
 for(const group of [['Bass','Ambience','Dynamic boost','Orbit'],['Clarity','Stereo width','Balance','Test speed']]){
   const side=document.createElement('div');channels.append(side);
   for(const n of group)slider(n,side,n==='Balance'?-100:n==='Test speed'?50:0,n==='Stereo width'?200:100,['Stereo width','Test speed'].includes(n)?100:0);
 }
 $('.clear-eq').onclick=()=>{for(const i of eq.querySelectorAll('input'))i.value=0;out.textContent='Equalizer reset'};
})();
(()=>{
 const root=document.querySelector('.scribe-demo');
 const $=s=>root.querySelector(s);
 const edit=$('textarea'),record=$('.stop-sample'),first=$('.library-view'),live=$('.scribe-live');
 let timer,elapsed=0,phrases;
 function update(){
   $('output').textContent='00:'+String(elapsed).padStart(2,'0');
   $('.words').textContent=(edit.value.trim().match(/\S+/g)||[]).length+' words';
 }
 edit.oninput=update;
 function stop(){clearInterval(timer);timer=null;record.textContent=elapsed===12?'Replay':'Resume'}
 function play(){
   record.textContent='Pause';
   timer=setInterval(()=>{
     elapsed++;
     if(!(elapsed%4)){
       const offset=edit.value.length;
       edit.setRangeText(' '+phrases[elapsed/4],offset,offset,'preserve');
       if(document.activeElement!==edit)edit.scrollTop=edit.scrollHeight;
     }
     update();if(elapsed===12)stop();
   },1000);
 }
 function restart(){stop();elapsed=0;edit.value=phrases[0];update();play()}
 $('.begin').onclick=async()=>{
   try{
     if(!phrases)phrases=await (await fetch('assets/native/transcript.json')).json();
     first.hidden=true;live.hidden=false;
     if(edit.value){if(elapsed<12)play()}else restart();
   }catch{$('.begin').textContent='Retry sample'}
 };
 $('.begin-alt').onclick=()=>$('.begin').click();
 $('.restart').onclick=restart;
 record.onclick=()=>timer?stop():elapsed===12?restart():play();
 $('.library-back').onclick=()=>{stop();live.hidden=true;first.hidden=false};
 $('.save').onclick=()=>{
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([edit.value],{type:'text/plain'}));
   link.download='Scriptorium-sample.txt';link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&timer)stop()}).observe(root);
})();
