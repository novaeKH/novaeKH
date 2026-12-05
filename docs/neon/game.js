'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),g=canvas.getContext('2d'),W=960,H=540
const keys=new Set(),touches=new Map(),storeKey='neonRelayV1'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sq=x=>x*x
const levels=[
 ['Крыши Авроры','#181345','#ad3795','#ff9860','#52f6ee',[
 [340,425],[195,370,85],[240,415,95,'bot'],[150,340,105],[310,390,100,'flag'],[210,320,110,'bot'],[155,265,95],[250,350,125,'spike'],[350,400,115,'end']]],
 ['Порт приливов','#071c40','#176892','#51d6cc','#a4ff78',[
 [260,420],[190,360,100,'lift'],[240,305,130,'bot'],[195,390,130,'spike'],[280,335,115,'flag'],[155,310,130,'lift'],[180,235,90,'bot'],[185,320,145,'lift'],[230,375,145,'bot'],[320,320,120,'end']]],
 ['Линия разлома','#211039','#982550','#ff793d','#ffcb66',[
 [275,405],[200,330,120,'gun'],[180,395,120,'fall'],[160,330,115,'fall'],[240,280,125,'bot'],[280,365,110,'flag'],[205,325,115,'gun'],[185,265,140,'fall'],[200,350,150,'spike'],[170,300,125,'lift'],[310,360,125,'end']]],
 ['Каскад','#150e46','#5439bd','#de75fc','#70eaff',[
 [240,420],[170,350,130,'fall'],[170,280,125,'lift'],[260,335,125,'gun'],[200,390,140,'spike'],[160,315,150,'fall'],[265,260,115,'flag'],[185,325,130,'bot'],[175,390,140,'lift'],[220,310,100,'gun'],[160,250,145,'fall'],[170,310,145,'fall'],[290,370,135,'end']]],
 ['Ядро сети','#150e32','#771549','#ff4174','#64fbff',[
 [280,415],[160,345,115,'lift'],[180,295,125,'bot'],[240,360,140,'flag'],[940,422,100,'boss']]]
]
let save={}
try{save=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(save))}catch{}}
let state='title',level=0,blocks,stars,foes,shots,p,cam=0,world,time=0,clock=0,particles=[],checkpoint=0,boss,portal,notice='',noticeTime=0,respawn=0,buffer=0,flash=0,dead=0,session=0,ready=0
let ac,sound=false,beat=-1
function music(){
 const i=Math.floor(time*4)
 if(!sound||i===beat)return
 beat=i
 let root=[146.83,116.54,174.61,130.81][Math.floor(i/8)%4]
 if(i%2===0)tone(root/2,.32,'triangle',.06)
 tone(root*[2,3,4,3,2,4,3,6][i%8],.21,'sine',.027)
}
function tone(freq,dur=.09,type='square',vol=.032){
 if(!sound||!ac)return
 const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime
 o.type=type;o.frequency.value=freq;o.connect(a);a.connect(ac.destination)
 a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start();o.stop(t+dur)
}
function audio(){try{ac=ac||new AudioContext();ac.resume();sound=!sound;$('#sound').textContent=sound?'Звук вкл.':'Звук выкл.';tone(660)}catch{}}
function notify(s,d=2){notice=s;noticeTime=d}
function burst(x,y,color,n=12){
 for(let i=0;i<n;i++)particles.push({x,y,vx:Math.random()*260-130,vy:-Math.random()*200,life:.26+Math.random()*.45,color})
}
function clearKeys(){keys.clear();touches.clear();buffer=0}
function menu(tag,heading,copy,actions){
 clearKeys();$('#menu').hidden=false;$('#tag').textContent=tag;$('h1').className=state==='title'?'':'compact'
 $('h1').innerHTML=heading;$('#copy').textContent=copy;$('#actions').replaceChildren()
 for(const [title,fn] of actions){const b=document.createElement('button');b.textContent=title;b.onclick=()=>{tone(540);fn()};$('#actions').append(b)}
}
function title(){
 state='title';build(0)
 const options=[[save.current?'Продолжить':'Играть',()=>start(save.current?.level||0,!!save.current)],['Уровни',select],['Управление',help]]
 menu('NOVAEKH  /  ARCADE','NEON<br><span>RELAY</span>','Доставь сигнал через ночной город. Пять районов, один кот и последнее ядро сети.',options)
}
function help(){state='help';menu('КАК ИГРАТЬ','Кот на связи','A/D или стрелки — бег. Пробел или ↑ — прыжок, нажми ещё раз в воздухе. Удерживай X для стрельбы. На телефоне используй кнопки под пальцами. Собирай кристаллы, активируй флаги и доберись до портала.',[['Назад',title],['Звук вкл./выкл.',audio]])}
function select(){state='select';menu('ВЫБОР РАЙОНА','Маршрут','Открывай новые районы, проходя предыдущие. ✦ — рекорд по кристаллам.',levels.map((l,i)=>[i+1+' · '+l[0]+(save.best?.[i]?'  ✦'+save.best[i]:''),()=>start(i)]).slice(0,(save.open||0)+1).concat([['Назад',title]]))}
function pause(){if(state==='pause')return resume();if(state!=='play')return;state='pause';menu('ПАУЗА',levels[level][0],'Прогресс сохраняется у флага и при переходе между районами.',[['Продолжить',resume],['Заново',()=>start(level)],['Меню',title],['Звук вкл./выкл.',audio]])}
function resume(){clearKeys();state='play';$('#menu').hidden=true;$('#pause').blur();$('#hudPause').blur()}
function build(i){
 level=i;blocks=[];stars=[];foes=[];shots=[];particles=[];boss=null;time=0;checkpoint=0;dead=0;session=0;respawn=0;flash=0;noticeTime=0
 let x=0
 levels[i][5].forEach(([w,y,gap=0,type=''],j)=>{
  x+=gap;const b={x,w,y,base:y,type,j,phase:j*2.1,fall:-1};blocks.push(b)
  if(type==='bot'||type==='gun')foes.push({b,x:x+w*.64,y:y-18,dir:-1,cd:1.2,hp:type==='gun'?3:2})
  if(type==='boss')boss={x:x+710,y:y-128,base:x+710,hp:24,cd:1.6,cycle:0}
  if(j&&type!=='flag'&&type!=='end'&&type!=='boss')stars.push({b,x:x+w/2,y:y-64,got:false})
  if(type==='end'||type==='boss')portal={x:x+w-84,y}
  x+=w
 });world=x;spawn()
}
function spawn(){
 let b=blocks[checkpoint];p={x:b.x+66,y:b.y,vx:0,vy:0,dir:1,ground:b,jumps:0,coyote:.1,hp:3,inv:1.2,cd:0}
 cam=clamp(p.x-276,0,world-W);shots=[];buffer=0
 for(let b of blocks)if(b.type==='fall'){b.fall=-1;b.y=b.base}
 if(boss){boss.hp=24;boss.cd=1.6;boss.cycle=0}
}
function savePoint(){save.current={level,checkpoint,got:stars.map(s=>s.got),dead,session};persist()}
function start(i,continued=false){
 let old=save.current;build(i)
 if(continued&&old?.level===i){checkpoint=old.checkpoint||0;stars.forEach((s,j)=>s.got=!!old.got[j]);dead=old.dead||0;session=old.session||0;spawn()}
 resume();savePoint()
 notify(checkpoint?'Сигнал восстановлен':[
 matchMedia('(pointer:coarse)').matches?'↑ ×2 — двойной прыжок  ·  ◎ — огонь':'Пробел ×2 — двойной прыжок  ·  X — огонь','Лифты движутся вверх и вниз','Розовые платформы падают','Меняй высоту второго прыжка','Уклоняйся от импульсов и стреляй в ядро'][i],3.6)
}
function finish(){
 const count=stars.filter(s=>s.got).length,last=level===levels.length-1
 save.best=save.best||{};save.best[level]=Math.max(save.best[level]||0,count)
 save.open=Math.max(save.open||0,Math.min(level+1,levels.length-1));save.current=last?null:{level:level+1,checkpoint:0,got:[]}
 persist();state='won';tone(880,.6,'triangle',.12)
 menu(last?'СИГНАЛ ДОСТАВЛЕН':'РАЙОН ПРОЙДЕН',last?'Город в сети!':levels[level][0],
 'Кристаллы '+count+' из '+stars.length+'  ·  Время '+Math.ceil(session)+' с  ·  Потери '+dead,
 [[last?'Пройти снова':'Дальше',()=>start(last?0:level+1)],['Повторить',()=>start(level)],['Меню',title]])
}
function die(){if(respawn)return;dead++;respawn=.62;tone(85,.38,'sawtooth');burst(p.x,p.y-20,'#ff66b7',25)}
function hurt(){if(p.inv>0||respawn)return;p.hp--;p.inv=1.4;flash=.17;tone(120,.16);if(!p.hp)die()}
function press(k){if(k==='jump'&&!keys.has(k))buffer=.15;keys.add(k)}
const bindings={KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyX:'fire',KeyJ:'fire'}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return}
 if(state!=='play'){if(e.code==='Enter'&&e.target.tagName!=='BUTTON'&&!e.repeat)$('#actions button')?.click();return}
 let k=bindings[e.code];if(k){e.preventDefault();if(!e.repeat)press(k)}
})
addEventListener('keyup',e=>keys.delete(bindings[e.code]))
addEventListener('blur',()=>{clearKeys();if(state==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);press(b.dataset.key)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{touches.delete(e.pointerId);if(![...touches.values()].includes(b.dataset.key))keys.delete(b.dataset.key)}
})
$('#sound').onclick=audio;$('#pause').onclick=$('#hudPause').onclick=pause
$('#full').onclick=()=>$('#stage').requestFullscreen?.().catch(()=>{});$('#exit').onclick=()=>document.exitFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true
function shoot(x,y,vx,vy,enemy){shots.push({x,y,vx,vy,enemy,life:2.5})}
function tick(dt){
 clock+=dt
 if(state!=='play')return
 particles=particles.filter(z=>{z.x+=z.vx*dt;z.y+=z.vy*dt;z.vy+=400*dt;return (z.life-=dt)>0})
 if(respawn){respawn=Math.max(0,respawn-dt);if(!respawn){spawn();notify('Ещё попытка!',1)}return}
 time+=dt;music();session+=dt;flash-=dt;noticeTime-=dt;p.inv-=dt;p.cd-=dt;buffer-=dt
 for(let b of blocks){
  let oldY=b.y
  if(b.type==='lift')b.y=b.base+Math.sin(time*1.85+b.phase)*39
  if(b.type==='fall'&&b.fall>=0){
   b.fall+=dt
   if(b.fall>.68)b.y=b.base+880*sq(b.fall-.68)
   if(b.fall>2.6){b.fall=-1;b.y=b.base}
  }
  if(b===p.ground){p.y+=b.y-oldY;if(b.y>540){die();return}}
 }
 let axis=Number(keys.has('right'))-Number(keys.has('left'))
 p.vx+=clamp(axis*309-p.vx,-2300*dt,2300*dt);if(axis)p.dir=axis
 if(p.ground)p.coyote=.095;else p.coyote-=dt
 if(buffer>0&&(p.coyote>0||p.jumps<2)){
  p.jumps=p.coyote>0?1:2;p.coyote=0;p.vy=p.jumps===1?-595:-545;p.ground=null;buffer=0
  tone(p.jumps===1?370:560,.14,'triangle',.09);burst(p.x,p.y,'#68faff',7)
 }
 let old=p.y;p.x=clamp(p.x+p.vx*dt,15,world-15);p.vy=Math.min(880,p.vy+1570*dt);p.y+=p.vy*dt;p.ground=null
 for(const b of blocks)if(p.x>b.x-10&&p.x<b.x+b.w+10&&p.vy>=0&&old<=b.y+.1&&p.y>=b.y&&b.y<530){
  p.y=b.y;p.vy=0;p.ground=b;p.jumps=0
  if(b.type==='fall'&&b.fall<0)b.fall=0
  if(b.type==='flag'&&checkpoint<b.j&&p.x>b.x+32){checkpoint=b.j;p.hp=3;savePoint();notify('Контрольная точка · здоровье восстановлено');tone(784,.28)}
  if(b.type==='spike'&&Math.abs(p.x-b.x-b.w/2)<38){hurt();p.vy=-370;p.ground=null}
 }
 if(p.y>565){die();return}
 if(p.y<45){p.y=45;p.vy=Math.max(0,p.vy)}
 for(const s of stars){s.y=s.b.y-65+Math.sin(3*time+s.x)*5
  if(!s.got&&Math.hypot(p.x-s.x,p.y-21-s.y)<36){s.got=true;tone(980,.18,'sine',.1);burst(s.x,s.y,'#ffdb6b')}}
 if(keys.has('fire')&&p.cd<=0){
  let src=p.y-23,target=[...foes,boss].filter(f=>f&&f.hp>0&&(f.x-p.x)*p.dir>0&&Math.abs(f.x-p.x)<530&&Math.abs(f.y-src)<220).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
  let a=target?Math.atan2(target.y-src,target.x-p.x):p.dir>0?0:Math.PI
  shoot(p.x+11*p.dir,src,Math.cos(a)*720,Math.sin(a)*720,false);p.cd=.195;tone(490,.07,'sawtooth',.015)
 }
 for(let f of foes){if(!f.hp)continue
  if(f.b.type==='bot'){f.x+=f.dir*82*dt;if(f.x<f.b.x+22||f.x>f.b.x+f.b.w-22)f.dir*=-1}
  else if(Math.abs(p.x-f.x)<428&&(f.cd-=dt)<=0){f.cd=1.8;let a=Math.atan2(p.y-18-f.y,p.x-f.x);shoot(f.x,f.y,225*Math.cos(a),225*Math.sin(a),true)}
  if(Math.abs(p.x-f.x)<28&&Math.abs(p.y-19-f.y)<28){
   if(p.vy>0&&old<=f.y-3){p.vy=-435;f.hp=0;p.jumps=1;burst(f.x,f.y,'#ff7d92')}else hurt()
  }
 }
 if(boss&&boss.hp>0){
  let f=boss;f.x=f.base+Math.sin(time*1.24)*72;f.y=294+Math.sin(time*2.25)*78
  if(p.x>f.base-725){
   if((f.cd-=dt)<=0){
    f.cycle++;f.cd=f.hp>12?1.75:1.24
    let a=Math.atan2(p.y-20-f.y,p.x-f.x)
    for(let o of (f.cycle%2?[0]:[-.32,0,.32]))shoot(f.x,f.y,240*Math.cos(a+o),240*Math.sin(a+o),true)
    tone(155,.15,'triangle')
   }
   if(Math.hypot(f.x-p.x,f.y-p.y+18)<56)hurt()
  }
 }
 shots=shots.filter(s=>{
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt
  if(s.life<0||s.y>550||s.y<0)return false
  if(s.enemy){if(Math.abs(s.x-p.x)<18&&Math.abs(s.y-p.y+20)<23){hurt();return false}}
  else for(let f of [...foes,boss])if(f&&f.hp>0&&Math.hypot(s.x-f.x,s.y-f.y)<(f===boss?48:23)){
   f.hp--;burst(s.x,s.y,'#ff7dad',f.hp?4:17)
   if(!f.hp){tone(235,.24);if(f===boss){notify('Ядро отключено · портал открыт');burst(f.x,f.y,'#ffe37e',50)}}
   return false
  }
  return true
 })
 if(respawn)return
 if(Math.abs(p.x-portal.x)<36&&Math.abs(p.y-portal.y)<58&&(!boss||!boss.hp))finish()
 cam+= (clamp(p.x-310,0,world-W)-cam)*(1-Math.exp(-7*dt))
}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function poly(pts,c){g.fillStyle=c;g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill()}
function label(s,x,y,size=16,c='#fff',align='left'){g.fillStyle=c;g.font='bold '+size+'px Arial';g.textAlign=align;g.fillText(s,x,y)}
function glow(x,y,r,c){
 let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');circle(x,y,r,a)
}
function seed(i){let a=Math.sin(i*93.13+5)*6347;return a-Math.floor(a)}
function sky(){
 let [,top,mid,warm,cyan]=levels[level],sky=g.createLinearGradient(0,0,0,510)
 sky.addColorStop(0,top);sky.addColorStop(.52,mid);sky.addColorStop(.78,warm);sky.addColorStop(1,top);box(0,0,W,H,sky)
 for(let i=0;i<115;i++){
  let x=(seed(i)*1040-cam*.045+2080)%1040,y=seed(i+139)*264
  g.globalAlpha=.58+.36*Math.sin(clock*2+i);box(x,y,2,2,'#fff')
  if(i%12===0){box(x-3,y,8,1,'#fff');box(x,y-3,1,8,'#fff')}
 }
 g.globalAlpha=1
 const sx=723-cam*.043,sy=185
 glow(sx,sy,224,warm+'aa')
 let sun=g.createLinearGradient(0,65,0,299);sun.addColorStop(0,'#fffab5');sun.addColorStop(.45,warm);sun.addColorStop(1,'#ff4c97')
 g.save();g.beginPath();g.arc(sx,sy,110,0,Math.PI*2);g.clip();box(sx-111,sy-111,223,115,sun)
 for(let i=0;i<10;i++)box(sx-111,sy+4+i*12,223,10-i*.7,sun);g.restore()
 for(let i=0;i<15;i++){
  let x=(seed(i+30)*1220+clock*(6+i%5)-cam*.1+2440)%1220-170,y=80+seed(i+52)*197
  box(x,y,55+i*4,3,'#ffcded44');box(x+28,y-4,34,4,'#ffaada32')
 }
 for(let layer=0;layer<3;layer++){
  let speed=[.13,.29,.54][layer],width=[48,73,94][layer],offset=cam*speed
  for(let j=-1;j<Math.ceil(W/width)+2;j++){
   let i=j+Math.floor(offset/width),x=j*width-offset%width,y=310+layer*69-seed(i+layer*125)*128
   let col=['#41205f','#241946','#10112b'][layer];box(x,y,width-3,560-y,col)
   box(x+7,y-9,24,10,col);if(i%3===0){box(x+16,y-40,2,40,col);box(x+15,y-42,4,4,'#ff849e')}
   box(x,y,width-3,3,layer===0?'#ae5c9b':'#654481')
   for(let m=0;m<4;m++)for(let n=0;n<9;n++)if(seed(i*171+m*22+n)>.54)
    box(x+6+m*(width-10)/4,y+10+n*14,width/8,4,[cyan+'72','#ff75b988','#ffb67a88'][(m+10+Math.abs(i))%3])
   if(layer===1&&i%4===0){box(x+5,y+9,7,88,'#e54da6');box(x+6,y+12,2,78,'#ffbbdb')}
  }
 }
 for(let i=0;i<4;i++){let x=((clock*46+i*249-cam*.2+1920)%1150)-100,y=140+seed(45+i)*130;box(x,y,26,5,'#221942');box(x+9,y-4,12,4,'#221942');box(x+11,y-3,8,2,cyan);box(x-9,y+2,10,2,'#ffb649')}
}
function cat(x,y,scale=1,dir=1,run=false,jumping=false){
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir*scale,scale)
 let t=Math.floor(clock*10)%2,white='#fff4df',shade='#b6b1de',ink='#191636'
 const pixel=(x,y,w,h,c)=>box(x,y,w,h,c)
 pixel(-25,-17+t*2,17,6,shade);pixel(-27,-23+t*2,6,10,white)
 pixel(-11,-23,22,18,ink);pixel(-8,-20,16,13,'#5555b0');pixel(2,-19,6,9,'#71f8ed')
 pixel(-12,-7,8,run&&t||jumping?3:7,white);pixel(5,-7,9,run&&!t||jumping?3:7,white)
 pixel(-15,-25,27,6,'#ff3f83');pixel(-26,-26+t*3,13,5,'#ff5b83');pixel(-37,-29+t*4,12,5,'#ff916e')
 pixel(-12,-47,6,12,white);pixel(-6,-42,5,7,white);pixel(9,-47,6,12,white);pixel(4,-42,5,7,white)
 pixel(-10,-43,3,6,'#fb8ab4');pixel(10,-43,3,6,'#fb8ab4')
 pixel(-13,-37,29,14,white);pixel(-10,-25,23,3,shade);pixel(-5,-35,22,10,ink)
 pixel(0,-33,4,6,'#49ffef');pixel(11,-33,3,6,'#49ffef');pixel(-15,-34,4,9,'#6560b4')
 g.restore()
}
function shard(x,y){glow(x,y,22,'#ffce4e88');poly([[x,y-12],[x+8,y],[x,y+12],[x-8,y]],'#ffb137');poly([[x,y-12],[x+2,y],[x-8,y]],'#fffab8');poly([[x-8,y],[x+2,y],[x,y+12]],'#ffe472')}
function platform(b){
 let {x,y,w,type}=b,c=type==='fall'?'#ff6eab':type==='lift'?'#ffcc63':levels[level][4]
 if(b.fall>=0&&b.fall<.68)x+=Math.sin(time*59)*3
 let h=['lift','fall'].includes(type)?24:560-y
 box(x,y,w,h,'#0b0c20');box(x,y,w,6,c);box(x,y+6,w,4,'#3d3863');box(x+3,y+11,w-6,4,'#22203f')
 for(let j=9;j<w-18;j+=27){box(x+j,y+11,13,3,c+'88');if(h>42)box(x+j,y+26,18,5,'#201d40')}
 if(h>55)for(let j=7;j<w-35;j+=52){box(x+j,y+44,42,126,'#12112b');box(x+j+4,y+48,2,99,'#252040')}
 if(type==='spike')for(let i=-2;i<=2;i++){let a=x+w/2+i*14;poly([[a-7,y],[a,y-22],[a+7,y]],'#ff407d');poly([[a-3,y-12],[a,y-22],[a+3,y-12]],'#fff')}
 if(type==='flag'){let ok=checkpoint>=b.j;box(x+65,y-84,4,84,'#e4dafa');poly([[x+69,y-84],[x+111,y-71],[x+69,y-55]],ok?'#6bffb8':'#ffb251');glow(x+67,y-84,28,ok?'#3affbd88':'#ff9f5099')}
}
function draw(){
 sky()
 if(state==='title'||state==='help'||state==='select'){
  platform({x:512,y:461,w:470});glow(720,402,140,'#5fffea4d');cat(720,460+Math.sin(clock*3)*2,3.3,1)
  for(let i=0;i<3;i++)shard(826+i*40,380+Math.sin(clock*3+i)*9-i*14)
  return
 }
 g.save();g.translate(-Math.round(cam),0)
 for(let b of blocks)if(b.x<cam+W&&b.x+b.w>=cam)platform(b)
 for(let s of stars)if(!s.got&&Math.abs(s.x-cam-480)<520)shard(s.x,s.y)
 const open=!boss||!boss.hp
 let {x,y}=portal;glow(x,y-46,87,open?'#6bffdf77':'#ff457744')
 for(let i=0;i<3;i++){g.strokeStyle=open?'#68ffdf':'#ff5087';g.lineWidth=3;g.beginPath();g.ellipse(x,y-46,23+5*Math.sin(clock*4+i),45-i*5,0,0,7);g.stroke()}
 label(open?'ВЫХОД':'ЗАКРЫТО',x,y-104,13,'#fff','center')
 for(let f of foes)if(f.hp){
  let {x,y}=f;box(x-17,y-10,34,24,'#3b123e');box(x-13,y-14,26,6,'#ff6f9a');box(x-12,y-5,24,9,'#f32f79');box(x-5,y-3,10,5,'#fff4ab')
  for(let i of [-1,1])box(x+11*i-4,y+13,8,5,'#c24c83')
  if(f.b.type==='gun'){box(x-23,y-7,10,12,'#ffb56f');box(x-3,y-23,6,10,'#ff91a8')}
 }
 if(boss&&boss.hp){
  let {x,y}=boss;glow(x,y,100,'#ff297b99')
  for(let i=0;i<8;i++){let a=i*Math.PI/4+clock*1.3;box(x+Math.cos(a)*52-6,y+Math.sin(a)*52-6,12,12,'#ff609c')}
  circle(x,y,44,'#1b1034');circle(x,y,37,'#971657');circle(x,y,29,'#291534');circle(x,y,boss.cd<.38?24:17,'#ff377b');circle(x-4,y-3,9,'#fffac1')
 }
 for(let z of shots){let c=z.enemy?'#ff3877':'#48faff';glow(z.x,z.y,18,c+'a0');circle(z.x,z.y,z.enemy?8:5,c);circle(z.x,z.y,3,'#fff')}
 if(!respawn){if(p.inv>0&&Math.floor(time*9)%2)g.globalAlpha=.58;cat(p.x,p.y,1,p.dir,Math.abs(p.vx)>50,!p.ground);g.globalAlpha=1}
 for(let z of particles)box(z.x,z.y,4,4,z.color)
 g.restore()
 if(flash>0)box(0,0,W,H,'#ff226622')
 box(16,14,316,46,'#090c26de');label('0'+(level+1)+'   '+levels[level][0],30,44,18);label('♥'.repeat(p.hp),314,45,23,'#ff779d','right')
 box(348,14,115,46,'#090c26de');shard(370,37);label(stars.filter(s=>s.got).length+' / '+stars.length,394,44,19)
 box(480,33,288,6,'#0e102f');box(480,33,288*clamp(p.x/portal.x,0,1),6,levels[level][4])
 if(boss?.hp&&p.x>boss.base-725){box(280,75,400,13,'#210d29');box(280,75,400*boss.hp/24,13,'#fc467f');label('ЯДРО',263,87,14,'#fff','right')}
 else if(noticeTime>0){let w=Math.max(240,notice.length*9.7+40);box(480-w/2,74,w,35,'#0c0927dc');label(notice,480,97,17,'#fff','center')}
}
let last=performance.now(),acc=0
function frame(now){acc+=Math.min(.075,(now-last)/1000);last=now;while(acc>=1/120){tick(1/120);acc-=1/120}draw();requestAnimationFrame(frame)}
title();requestAnimationFrame(frame)
