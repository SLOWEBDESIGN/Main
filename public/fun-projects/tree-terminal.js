'use strict';
(() => {
 const panel = document.querySelector('.tree-preview');
 if (!panel) return;
 const live = panel.querySelector('.tree-live');
 const status = panel.querySelector('[data-tree-status]');
 const keys = panel.querySelector('.tree-inline-keys');
 const terminal = new Terminal({rows:29,cols:88,scrollback:0,disableStdin:true,
  fontFamily:'Menlo, monospace', fontSize:8, theme:{background:'#000'}});
 terminal.open(live);
 function fit(){if(live.clientWidth)terminal.options.fontSize=Math.max(4,Math.floor(live.clientWidth / terminal.cols / .63));}
 new ResizeObserver(fit).observe(live);
 let data,index=0,visible=false,writing=false;
 const state={spin:!matchMedia('(prefers-reduced-motion: reduce)').matches,lights:true,snow:true};
 function draw(){
  if(!data||writing)return;
  const frames=data[Number(state.lights)+''+Number(state.snow)];
  writing=true;
  terminal.write(frames[index],()=>{writing=false;});
 }
 function action(key){
  if(!data)return;
  if(key in state)state[key]=!state[key];
  else if(key==='left')index=(index+23)%24;
  else if(key==='right')index=(index+1)%24;
  else if(key==='replay'){index=0;state.spin=true;}
  for(const button of keys.querySelectorAll('[aria-pressed]'))button.setAttribute('aria-pressed',String(state[button.dataset.treeKey]));
  draw();
 }
 keys.addEventListener('click',e=>{const key=e.target.closest('button')?.dataset.treeKey;if(key)action(key);});
 panel.addEventListener('keydown',e=>{
  const key={ArrowLeft:'left',ArrowRight:'right',p:'spin',l:'lights',n:'snow',r:'replay'}[e.key];
  if(key){e.preventDefault();action(key);}
 });
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(panel);
 setInterval(()=>{if(data&&visible&&state.spin&&!document.hidden){index=(index+1)%24;draw();}},200);
 fetch(new URL('assets/tree-frames.json',document.baseURI)).then(r=>{if(!r.ok)throw Error();return r.json();}).then(frames=>{
  data=frames;fit();draw();
  status.textContent='Use the controls or arrow keys while focused here.';
  keys.querySelector('[data-tree-key=spin]').setAttribute('aria-pressed',String(state.spin));
 }).catch(()=>{status.textContent='The tree preview could not load.';});
})();
