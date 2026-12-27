'use strict';
(()=>{
const lab=document.querySelector('.watch-lab'), screen=lab.querySelector('canvas'), crown=lab.querySelector('.crown');
const grid=lab.querySelector('.toy-grid'), tabs=[...lab.querySelectorAll('.toy-modes button')];
const morse={".-": "A", "-...": "B", "-.-.": "C", "-..": "D", ".": "E", "..-.": "F", "--.": "G", "....": "H", "..": "I", ".---": "J", "-.-": "K", ".-..": "L", "--": "M", "-.": "N", "---": "O", ".--.": "P", "--.-": "Q", ".-.": "R", "...": "S", "-": "T", "..-": "U", "...-": "V", ".--": "W", "-..-": "X", "-.--": "Y", "--..": "Z", ".----": "1", "..---": "2", "...--": "3", "....-": "4", ".....": "5", "-....": "6", "--...": "7", "---..": "8", "----.": "9", "-----": "0", ".-.-.-": ".", "--..--": ",", "..--..": "?", "-.-.--": "!"};
let ctx=screen.getContext('2d');
ctx.scale(3,3);
const side=240;
const center = side / 2;
const tau = 2 * Math.PI;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const wrap = (n, period) => ((n % period) + period) % period;
let mode, model, gesture, frame;


function circle(x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, tau);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(x, y, endX, endY, color, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function metal(x, y, radius, brass = false) {
  const gradient = ctx.createRadialGradient(x - radius / 3, y - radius / 3, 1, x, y, radius);
  gradient.addColorStop(0, brass ? '#ffdc91' : '#edeef1');
  gradient.addColorStop(.55, brass ? '#b37a34' : '#888c92');
  gradient.addColorStop(1, brass ? '#5b351a' : '#2b2c30');
  circle(x, y, radius, gradient);
}
function gear(x,y,radius,teeth,rotation) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(rotation);
  for (let tooth = 0; tooth < teeth; tooth++) {
    ctx.rotate(tau / teeth);
    ctx.fillStyle = '#a4a6ab';
    ctx.fillRect(-5,-radius-5,10,14);
  }
  metal(0,0,radius);
  circle(0,0,9,'#151719');
  ctx.restore();
}
function drawToy(dt) {
  const m = model;
  if (mode === 'disco') return drawDisco(dt);
  const recess = ctx.createLinearGradient(0,0,0,side);
  recess.addColorStop(0,'#000');
  recess.addColorStop(.5,'#1a1f26');
  recess.addColorStop(1,'#333');
  ctx.fillStyle = recess;
  ctx.fillRect(0,0,side,side);
  switch (mode) {
    default:return extras(m,dt);
    case 'mechanical-switch': {
      const translation=gesture ? gesture.current.x-gesture.start.x : 0;
      const progress=clamp(Number(m.on)+translation/104,0,1);
      const thumbX=68+104*progress;
      circle(center,65,4,m.on?'#fac26e':'#4a4a4a');
      ctx.fillStyle='#a2a5aa';ctx.beginPath();ctx.roundRect(32,89,176,70,35);ctx.fill();
      ctx.fillStyle=recess;ctx.beginPath();ctx.roundRect(35,92,170,64,32);ctx.fill();
      ctx.fillStyle=`rgb(250 194 110 / ${.45*progress})`;ctx.beginPath();ctx.roundRect(37,94,60+104*progress,60,30);ctx.fill();
      metal(thumbX,124,30);
      for(const x of [-5,0,5])line(thumbX+x,117,thumbX+x,131,'#0006');
      ctx.fillStyle=m.on?'#fac26e':'#a4a6ab';ctx.font='600 16px monospace';ctx.textAlign='center';
      ctx.fillText(m.on?'ON':'OFF',center,182);
      break;
    }
    case 'clicky-buttons':
      metal(center,center,m.pressed ? 57 : 65);
      circle(center,center,m.pressed ? 49 : 55,m.pressed ? '#b87936' : '#fac26e');
      break;
    case 'brass-rotary-dial':
      for(let tick=0;tick<36;tick++){
        const a=tick*Math.PI/18;
        const inner=tick%6===0?89:97;
        line(center+Math.cos(a)*inner,center+Math.sin(a)*inner,center+Math.cos(a)*104,center+Math.sin(a)*104,'#d8b77e');
      }
      metal(center,center,81,true);
      line(center,center,center+Math.cos(m.angle)*67,center+Math.sin(m.angle)*67,'#392411',5);
      break;
    case 'metal-slider': {
      const y=194-m.value*148;
      line(center,36,center,204,'#050607',16);
      for(let i=0;i<=10;i++) line(149,46+i*14.8,160,46+i*14.8,'#b4a895');
      metal(center,y,27);
      break;
    }
    case 'analog-joystick':
      circle(center,center,85,'#101316');
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        const strength=Math.max(0,(m.dx*Math.cos(a)+m.dy*Math.sin(a))/65);
        circle(center+Math.cos(a)*93,center+Math.sin(a)*93,3,`hsl(37 90% ${26+strength*48}%)`);
      }
      metal(center+m.dx,center+m.dy,31);
      break;
    case 'interlocking-gears':
      gear(82,95,53,14,m.angle);
      gear(164,159,41,11,-m.angle*14/11);
      break;
    case 'mechanical-rollers':
      for(let index=0;index<3;index++){
        const x=25+index*66;
        ctx.save();ctx.beginPath();ctx.roundRect(x,32,57,176,12);ctx.clip();
        ctx.fillStyle='#353b42';ctx.fillRect(x,32,57,176);
        for(let row=-1;row<16;row++){
          const y=35+row*12+wrap(m.rollers[index],12);
          const distance=Math.abs(y-center)/88;
          const inset=5+clamp(distance,0,1)*6;
          line(x+inset,y,x+57-inset,y,(row-Math.trunc(m.rollers[index]/12))%4===0?'#fac26e':'#ccc',3);
        }
        ctx.restore();
      }
      break;
    case 'bouncing-ball':
      for(const axis of ['x','y']){
        const velocity=axis==='x'?'vx':'vy';
        m[velocity]=clamp(m[velocity]*Math.exp(-.35*dt),-540,540);
        m[axis]+=m[velocity]*dt;
        if(m[axis]<17||m[axis]>side-17){m[axis]=clamp(m[axis],17,side-17);m[velocity]*=-.82;}
      }
      if(gesture) line(m.x,m.y,m.x+(m.x-gesture.current.x)*.6,m.y+(m.y-gesture.current.y)*.6,'#fac26e',3);
      metal(m.x,m.y,16,true);
      break;
    case 'particle-field':
      for(const mote of m.particles){
        if(gesture){
          const dx=gesture.current.x-mote.x,dy=gesture.current.y-mote.y;
          const distance=Math.max(Math.hypot(dx,dy),8);
          mote.vx+=dx/distance*90*dt; mote.vy+=dy/distance*90*dt;
        }
        mote.x=wrap(mote.x+mote.vx*dt,side); mote.y=wrap(mote.y+mote.vy*dt,side);
        mote.vx*=Math.exp(-.7*dt);mote.vy*=Math.exp(-.7*dt);
        circle(mote.x,mote.y,mote.radius,mote.color);
      }
      break;
  }
}

function resetToy() {
  model = {
    x: mode==='disco'?.5:center,y:mode==='disco'?.5:center,
    vx:0,vy:0,dx:0,dy:0,value:.5,angle:0,rollers:[0,0,0],
    number:0,popped:new Set(),marks:"",text:"",strokes:[],on:false,pressed:false,phase:0,tempo:1,hue:.73,spread:.55,twist:0,pattern:0,stage:0,burst:0,
    particles:Array.from({length:48},(_,i)=>({
      x:Math.random()*side,y:Math.random()*side,vx:Math.random()*80-40,vy:Math.random()*80-40,
      radius:1+i%3,color:`hsl(${35+i*9} 82% 69%)`
    }))
  };
  gesture=undefined;
}

// ToyPicker.swift order. This browser version maps wrist tilt to pointer travel.
const toys=[
 ['counter','Counter','Drag vertically or turn the crown.'],
 ['toggle','Toggle','Flick the lever up or down.'],
 ['home','Home Switch','Tap the rocker to turn the light on.'],
 ['mechanical-switch','Switch','Swipe left or right, or tap to switch.'],
 ['brass-rotary-dial','Dial','Trace a circle or turn the crown.'],
 ['metal-slider','Slider','Drag the metal knob up and down.'],
 ['analog-joystick','Joystick','Pull in any direction and let go.'],
 ['interlocking-gears','Gears','Drag in a circle to turn both gears.'],
 ['mechanical-rollers','Rollers','Swipe each roller up and down.'],
 ['clicky-buttons','Button','Press and release the button.'],
 ['wf','WF Key','Hold the key to light it up.'],
 ['morse','Morse','Tap for a dot. Hold for a dash. Pause to decode.'],
 ['disco','Disco 2','Draw on the screen. Turn the crown to change effects.'],
 ['bouncing-ball','Bounce','Pull away from the ball, then release.'],
 ['pop','Popper','Sweep across the bubbles to pop them.'],
 ['dice','Dice','Tap to roll, or turn the crown.'],
 ['spinner','Spinner','Flick a blade to spin it.'],
 ['particle-field','Particles','Hold to gather particles. Lift to scatter.'],
 ['squish','Squishy','Press and stretch the gel.'],
 ['corner','Corners','Tap to redirect the bouncing logo.'],
 ['gyro','Gyro','Move across the screen to tilt the ball.'],
 ['needles','Needles','Comb the fibers. Turn the crown for color.']
];
const box=(x,y,w,h,r,color)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()};
function text(value,x,y,size,color='#fff'){
 ctx.font='700 '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(value,x,y);
}
function drawDisco(dt){
 const m=model;
 m.phase+=dt;
 const time=m.phase, at=gesture?.current;
 ctx.fillStyle='#090319';ctx.fillRect(0,0,240,240);
 ctx.save();
 if(m.pattern===0){
   ctx.translate(120,120);
   ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
   // Eight mirrored petals and a live, mirrored trail share the same transform.
   for(let i=0;i<8;i++){
     ctx.rotate(tau/8);
     for(let j=0;j<6;j++){
       const length=104-j*13+6*Math.sin(time*1.7+j*.61);
       const width=38-j*4;
       ctx.beginPath();ctx.moveTo(0,0);
       ctx.bezierCurveTo(-width*.19,length*.45,-width*1.22,length*.83,0,length);
       ctx.bezierCurveTo(width*1.22,length*.83,width*.19,length*.45,0,0);
       ctx.strokeStyle='hsl('+wrap(188+j*32+time*20,360)+' 100% 58%)';
       ctx.lineWidth=3.8-j*.38;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=10;ctx.stroke();
     }
     for(const dot of m.strokes)circle(dot.x,dot.y,dot.r,'hsl('+dot.h+' 99% 65%)');
   }
   m.strokes=m.strokes.filter(dot=>(dot.r-=dt*4)>0);
 }else if(m.pattern===1){
   for(let x=9;x<238;x+=13){
     const spike=at?Math.max(0,1-Math.abs(at.x-x)/48)*110:0;
     const h=clamp(96+64*Math.sin(x/39+time*4)*Math.cos(x/19-time*5)+spike,16,203);
     for(let y=0;y<h;y+=9)box(x,216-y,10,7,2,'hsl('+(180+x*.63+y*.4)+' 100% 63%)');
   }
 }else{
   for(let i=0;i<13;i++){
     const r=wrap(i*14+time*47,182);
     ctx.strokeStyle='hsl('+(190+i*17)+' 100% 65%)';ctx.lineWidth=2+r*.032;
     ctx.beginPath();ctx.roundRect(m.x-r,m.y-r,r*2,r*2,r*.42);ctx.stroke();
   }
 }
 ctx.restore();
}
function extras(m,dt){
 const p=gesture?.current||m;
 m.phase+=dt;
 switch(mode){
 case 'counter':
   box(28,87,184,66,16,'#fbc577');
   for(let i=-2;i<=2;i++)text(m.number+i,120,137+i*52,i?29:46,i?'#c2c8d1':'#27211a');
   break;
 case 'toggle':
   metal(120,120,79);circle(120,120,48,'#08090d');
   line(120,120,120,m.on?55:185,'#a2a8b2',24);metal(120,m.on?55:185,30);
   circle(120,21,5,m.on?'#69e196':'#de6245');break;
 case 'home':
   box(43,15,154,210,17,m.on?'#fff4d9':'#a6a5a2');box(64,34,112,172,12,'#575556');
   box(66,m.on?44:36,108,162,8,m.on?'#fff':'#e9e9ea');box(99,67,42,7,3,m.on?'#5bf8a0':'#808082');
   line(70,119,170,119,'#acacae',1);break;
 case 'wf':
   box(29,32,182,180,29,'#6c7078');box(34,m.pressed?44:27,172,162,26,m.pressed?(performance.now()-gesture.down>380?'hsl('+m.phase*200+' 95% 65%)':'white'):'#111115');
   text('WF',120,m.pressed?139:122,44,m.pressed?'black':'white');break;
 case 'morse':
   if(!gesture&&m.marks&&performance.now()-m.up>=700){m.text+=(morse[m.marks]||'?');m.marks=''}
   text(m.text.slice(-8)||'MORSE',120,54,23);text(m.marks||'·  −',120,90,28,'#ffc47c');
   metal(120,157,m.pressed?42:49,true);circle(120,157,33,m.pressed?'#ffb241':'#1d1a15');break;
 case 'pop':
   for(let i=0;i<25;i++){
     const x=40+i%5*40,y=40+Math.floor(i/5)*40;
     circle(x,y,19,'#16121b');circle(x,y,m.popped.has(i)?12:17,'hsl('+(i*9+155)+' 80% '+(m.popped.has(i)?23:65)+'%)');
     if(!m.popped.has(i))circle(x-4,y-6,4,'#ffffffa0');
   }break;
 case 'dice':{
   m.burst=Math.max(0,m.burst-dt*3);
   ctx.save();ctx.translate(120,120);ctx.rotate(m.burst*4-.13);box(-74,-70,148,148,24,'#9c99bc');box(-74,-78,148,148,24,'#fff8ea');
   const spots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
   for(const i of spots[wrap(m.number+4,6)])circle((i%3-1)*45,(Math.floor(i/3)-1)*44-3,11,'#211c27');ctx.restore();break;
 }
 case 'spinner':
   m.angle+=dt*m.vx;m.vx*=Math.exp(-.8*dt);
   ctx.save();ctx.translate(120,120);ctx.rotate(m.angle);
   for(let i=0;i<3;i++){ctx.rotate(tau/3);line(0,0,0,70,'#7c67d6',54);metal(0,71,32);circle(0,71,20,'#161427')}
   metal(0,0,31,true);ctx.restore();break;
 case 'squish':
   ctx.save();ctx.translate(120,120);
   if(gesture){ctx.rotate(Math.atan2(p.y-120,p.x-120));ctx.scale(.78+Math.hypot(p.x-120,p.y-120)/175,.74)}
   for(let r=83;r>0;r-=2)circle(25-r*.3,-25+r*.3,r,'hsl('+(268+r*.57)+' 90% '+(92-r*.67)+'%)');
   ctx.restore();break;
 case 'corner':
   for(const axis of ['x','y']){
     const v='v'+axis, pad=axis==='x'?36:22;
     m[axis]+=m[v]*dt;
     if(m[axis]<pad||m[axis]>240-pad){m[axis]=clamp(m[axis],pad,240-pad);m[v]*=-1;m.hue+=.17}
   }
   box(m.x-36,m.y-22,72,44,13,'hsl('+m.hue*360+' 95% 65%)');text('WF',m.x,m.y+9,26,'black');break;
 case 'gyro':
   circle(120,120,112,'#09090c');circle(120,120,105,'#252730');
   for(const axis of ['x','y'])m[axis]+=(m.target[axis]-m[axis])*Math.min(1,12*dt);
   metal(m.x,m.y,26,true);break;
 case 'needles':
   for(let x=0;x<=240;x+=8)for(let y=0;y<=240;y+=8){
     const a=Math.atan2(y-p.y,x-p.x)+.5*Math.sin(m.phase*2+(x+y)*.04);
     line(x,y,x+Math.cos(a)*14,y+Math.sin(a)*14,'hsl('+(135+m.number*12+Math.hypot(x-p.x,y-p.y))+' 90% 65%)',2.5);
   }break;
 }
}
function reset(i){
 mode=toys[i][0];resetToy();
 model.x=model.y=120;model.target={x:120,y:120};
 if(mode==='corner'){model.vx=106;model.vy=91}
 if(mode==='spinner')model.vx=3;
}
let selected=12, page=2;
const thumbs=toys.map(([id,name],i)=>{
 const c=document.createElement('canvas');c.width=c.height=120;ctx=c.getContext('2d');ctx.scale(.5,.5);
 reset(i);drawToy(0);return c;
});
ctx=screen.getContext('2d');
function pick(i){
 selected=i;reset(i);page=Math.floor(i/6);
 screen.setAttribute('aria-label',toys[i][1]+' watch face');
 lab.querySelector('h3').textContent=toys[i][1];lab.querySelector('.toy-info p').textContent=toys[i][2];
 for(const b of grid.children)b.setAttribute('aria-pressed',+b.dataset.index===i);
 drawToy(0);
}
function showPage(n){
 page=wrap(n,4);
 tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===Math.floor(page/2)));
 grid.replaceChildren();
 for(let i=page*6;i<Math.min(page*6+6,toys.length);i++){
   const b=document.createElement('button');b.dataset.index=i;
   b.append(thumbs[i],toys[i][1]);b.onclick=()=>pick(i);grid.append(b);
 }
 lab.querySelector('.toy-nav div').textContent=(page+1)+' / 4';
 pick(Math.floor(selected/6)===page?selected:page*6);
}
tabs.forEach((b,i)=>b.onclick=()=>showPage(i*2));
lab.querySelector('.toy-back').onclick=()=>showPage(page-1);
lab.querySelector('.toy-next').onclick=()=>showPage(page+1);
showPage(page);
let start;
grid.addEventListener('pointerdown',e=>{start=e.clientX});
grid.addEventListener('pointerup',e=>{if(Math.abs(e.clientX-start)>45)showPage(page+Math.sign(start-e.clientX))});
function position(e){
 const r=screen.getBoundingClientRect();
 const point=new DOMPoint(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);
 const local=point.matrixTransform(new DOMMatrix(getComputedStyle(lab.querySelector('.watch-prop')).transform).inverse());
 return {x:clamp(120+local.x*240/screen.clientWidth,0,240),y:clamp(120+local.y*240/screen.clientHeight,0,240)};
}
function move(at){
 const m=model;
 if(mode==='gyro'){
   const scale=Math.min(1,80/(Math.hypot(at.x-120,at.y-120)||1));
   m.target={x:120+(at.x-120)*scale,y:120+(at.y-120)*scale};
 }
 if(!gesture)return;
 const last=gesture.current;
 gesture.current=at;
 switch(mode){
 case 'disco':case 'needles':
   m.x=at.x;m.y=at.y;
   m.strokes.push({x:at.x-120,y:at.y-120,h:m.phase*180,r:6});
   if(m.strokes.length>60)m.strokes.shift();break;
 case 'counter':m.number=gesture.value+Math.round((gesture.start.y-at.y)/25);break;
 case 'pop':{
   const col=Math.round((at.x-40)/40), row=Math.round((at.y-40)/40);
   if(col>=0&&col<5&&row>=0&&row<5)m.popped.add(col+row*5);
   break;
 }
 case 'analog-joystick':{
   const k=Math.min(1,65/(Math.hypot(at.x-120,at.y-120)||1));m.dx=(at.x-120)*k;m.dy=(at.y-120)*k;break;
 }
 case 'metal-slider':m.value=clamp((194-at.y)/148,0,1);break;
 case 'brass-rotary-dial':case 'spinner':case 'interlocking-gears':{
   const d=wrap(Math.atan2(at.y-120,at.x-120)-Math.atan2(last.y-120,last.x-120)+Math.PI,tau)-Math.PI;
   m.angle+=d;if(mode==='spinner'&&d)m.vx=clamp(d*42,-16,16);break;
 }
 case 'mechanical-rollers':m.rollers[gesture.roller]+=at.y-last.y;break;
 }
}
function press(at){
 if(model.popped.size===25)model.popped.clear();
 gesture={start:at,current:at,down:performance.now(),value:model.number,roller:clamp(Math.floor((at.x-25)/66),0,2)};
 model.pressed=true;move(at);
}
function release(at){
 if(!gesture)return;
 const dx=at.x-gesture.start.x,dy=at.y-gesture.start.y,m=model;
 switch(mode){
 case 'toggle':case 'home':m.on=Math.abs(dy)<12?!m.on:dy<0;break;
 case 'mechanical-switch':if(Math.abs(dx)>17)m.on=dx>0;else if(Math.hypot(dx,dy)<18)m.on=!m.on;break;
 case 'morse':
   if(m.up&&performance.now()-m.up>1800)m.text+=' ';
   m.up=performance.now();m.marks+=m.up-gesture.down>=200?'-':'.';break;
 case 'dice':m.number+=1+Math.floor(Math.random()*5);m.burst=1;break;
 case 'bouncing-ball':m.vx=(m.x-at.x)*5||188;m.vy=(m.y-at.y)*5||-170;break;
 case 'particle-field':
   for(const dot of m.particles){
    const strength=155/Math.max(8,Math.hypot(dot.x-at.x,dot.y-at.y));
    dot.vx+=(dot.x-at.x)*strength;dot.vy+=(dot.y-at.y)*strength;
   }break;
 case 'corner':m.vx*=-1;m.vy*=.92+Math.random()*.22;m.hue+=.17;break;
 case 'spinner':if(Math.hypot(dx,dy)<5)m.vx=11;break;
 case 'counter':if(Math.abs(dy)<5)m.number++;break;
 }
 end();
}
function end(){gesture=undefined;model.pressed=false;model.dx=model.dy=0}
screen.onpointerdown=e=>{if(e.button||gesture)return;screen.setPointerCapture(e.pointerId);press(position(e))};
screen.onpointermove=e=>{if(screen.hasPointerCapture(e.pointerId)||!gesture)move(position(e))};
screen.onpointerup=e=>{if(screen.hasPointerCapture(e.pointerId))release(position(e))};
screen.onlostpointercapture=end;
function turn(step){
 const m=model;
 switch(mode){
 case 'disco':
   m.pattern=wrap(m.pattern+step,3);
   lab.querySelector('.toy-info p').textContent=['Kaleido · Draw a mirrored trail.','EQ · Sweep across the bars.','Warp · Drag the tunnel.'][m.pattern];break;
 case 'mechanical-switch':case 'home':case 'toggle':m.on=step>0;break;
 case 'metal-slider':m.value=clamp(m.value+step*.06,0,1);break;
 case 'spinner':m.vx=clamp(m.vx+step*3,-18,18);break;
 case 'mechanical-rollers':m.rollers[1]+=step*12;break;
 case 'brass-rotary-dial':case 'interlocking-gears':m.angle+=step*.22;break;
 case 'dice':case 'counter':case 'needles':m.number+=step;break;
 default:showPage(page+Math.sign(step));
 }
}
let y,wheel=0,moved=false;
crown.onpointerdown=e=>{moved=false;y=e.clientY;crown.setPointerCapture(e.pointerId)};
crown.onpointermove=e=>{
 if(!crown.hasPointerCapture(e.pointerId))return;
 const n=Math.trunc((y-e.clientY)/15);
 if(n){moved=true;turn(n);y-=n*15;crown.style.backgroundPositionY=y+'px'}
};
crown.onclick=e=>{if(!moved||!e.detail)turn(1)};
for(const el of [crown,screen]){
 el.onkeydown=e=>{
   if(e.key.startsWith('Arrow')){e.preventDefault();turn(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)}
   if(el===screen&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)press({x:120,y:120})}
 };
 el.onkeyup=e=>{if(el===screen&&[' ','Enter'].includes(e.key))release({x:120,y:120})};
}
crown.addEventListener('wheel',e=>{
 if(e.ctrlKey)return;
 e.preventDefault();wheel+=e.deltaY;
 if(Math.abs(wheel)>28){turn(Math.sign(wheel));wheel=0}
},{passive:false});
let previous=0;
function paint(now){
 if(now-previous>=32){
   const dt=Math.min(.05,(now-previous)/1000);previous=now;
   drawToy(reduceMotion.matches&&!gesture&&!['dice','gyro','bouncing-ball','particle-field','spinner'].includes(mode)?0:dt);
 }
 frame=requestAnimationFrame(paint);
}
new IntersectionObserver(([entry])=>{
 cancelAnimationFrame(frame);
 if(entry.isIntersecting)frame=requestAnimationFrame(paint);
}).observe(screen);
})();
