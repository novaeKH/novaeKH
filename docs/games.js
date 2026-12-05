function game(which){
  view.innerHTML=''
  const say=text=>statusLine.textContent=text
  const gameKey='novaeKH.lab.'+tabs[which]
  function record(value=0,low=false){
    try{
      let last=Number(localStorage.getItem(gameKey))||0
      if(value>0&&(!last||(low?value<last:value>last))){
        localStorage.setItem(gameKey,String(value))
        return value
      }
      return last||'—'
    }catch{return '—'}
  }
  function panel(title,desc,controls){
    aside.innerHTML='<small>МИНИ-ИГРА</small><h1>'+title+'</h1><p>'+desc+'</p>'+controls
  }
  if(which===4){
    panel('Угадай корреляцию','Оцени связь между X и Y по облаку точек. Чем ближе оценка к коэффициенту Пирсона, тем больше очков. За пять раундов можно набрать 500.',
      range('guess','Моя оценка',-1,1,0,.01)+row(btn('send','Проверить','go')+btn('again','Сначала'))+
      '<p id="feedback" aria-live="polite"></p><details><summary>Как читать график</summary><p>Если облако вытянуто вверх вправо, связь положительная, вниз вправо — отрицательная. Чем ближе точки к прямой, тем ближе модуль коэффициента к единице. За каждые 0,01 ошибки снимается одно очко, минимум за раунд — 0.</p></details>')
    view.innerHTML='<canvas width="1200" height="900" aria-label="Диаграмма рассеяния X и Y"></canvas>'
    const canvas=$('canvas'),g=canvas.getContext('2d'),slider=$('#guess')
    g.scale(2,2)
    let turn=0,score=0,actual,answered=false
    const sum=a=>a.reduce((s,v)=>s+v,0)
    const signal=()=>{let a=Array.from({length:85},()=>rnd()+rnd()+rnd()+rnd()-2),m=sum(a)/a.length;return a.map(v=>v-m)}
    function next(){
      turn++;answered=false;slider.disabled=false;slider.value=0;$('#num').textContent='0,00';$('#send').textContent='Проверить';$('#feedback').textContent=''
      const x=signal(),noise=signal(),r=rnd()*1.96-.98
      const y=x.map((v,i)=>r*v+Math.sqrt(1-r*r)*noise[i])
      const norm=a=>Math.sqrt(sum(a.map(v=>v*v)))
      actual=sum(x.map((v,i)=>v*y[i]))/(norm(x)*norm(y))
      const scale=190/Math.max(...x.map(Math.abs),...y.map(Math.abs))
      g.fillStyle='#0b2425';g.fillRect(0,0,600,450)
      for(let i=-6;i<=6;i++){
        g.fillStyle=i?'#204342':'#52857b';g.fillRect(300+i*40,20,1,410);g.fillRect(30,225+i*40,540,1)
      }
      g.fillStyle='#d4e8dc';g.font='18px Arial';g.fillText('X',565,216);g.fillText('Y',310,28)
      x.forEach((v,i)=>{g.beginPath();g.arc(300+scale*v,225-scale*y[i],5.8,0,7);g.fillStyle='#77f1dcce';g.fill()})
      say('Раунд '+turn+'/5 · '+score+' очков · Рекорд '+record())
    }
    const fmt=v=>v.toFixed(2).replace('.',',')
    slider.oninput=()=>$('#num').textContent=fmt(+slider.value)
    $('#send').onclick=()=>{
      if(answered){if(turn===5){turn=score=0}return next()}
      let points=Math.max(0,100-Math.round(100*Math.abs(actual-Number(slider.value))))
      score+=points;answered=true;slider.disabled=true
      $('#feedback').textContent='Корреляция '+fmt(actual)+' · ваша оценка '+fmt(+slider.value)+' · +'+points+' очков'
      say((turn===5?'Итог':'Раунд '+turn+'/5')+' · '+score+'/500 · Рекорд '+record(turn===5?score:0))
      $('#send').textContent=turn===5?'Сыграть ещё':'Дальше'
    }
    $('#again').onclick=()=>{turn=score=0;next()};next()
  }else if(which===5){
    panel('Найди пары','Открывай по две карточки и запоминай символы. Найди восемь пар за минимальное число ходов.',row(btn('again','Новая партия','go')))
    let opened=[],matched=new Set(),moves=0,deck,lock
    function start(){
      clearTimeout(timer);lock=false;opened=[];matched.clear();moves=0
      deck=shuffle([...('πΣλ∞ΔθμΩ'.repeat(2))])
      view.innerHTML='<div class="board">'+deck.map((v,i)=>btn('pair'+i,'?','pair')).join('')+'</div>'
      deck.forEach((_,i)=>$('#pair'+i).onclick=()=>{
        if(lock||matched.has(i)||opened.includes(i))return
        opened.push(i)
        if(opened.length===2){
          moves++
          if(deck[opened[0]]===deck[i]){opened.forEach(j=>matched.add(j));opened=[]}
          else{lock=true;timer=setTimeout(()=>{opened=[];lock=false;paintPairs()},780)}
        }
        paintPairs()
      });paintPairs()
    }
    function paintPairs(){
      deck.forEach((v,i)=>{
        const b=$('#pair'+i),show=opened.includes(i)||matched.has(i)
        b.textContent=show?v:'?';b.className='pair'+(matched.has(i)?' match':show?' open':'')
        b.setAttribute('aria-label','Карта '+(i+1)+(show?' '+v:' закрыта'))
      })
      say((matched.size===16?'Победа!':'Пары '+matched.size/2+'/8')+' · Ходы '+moves+' · Лучший результат '+record(matched.size===16?moves:0,true))
    }
    $('#again').onclick=start;start()
  }else{
    panel('2048','Сдвигай плитки стрелками, кнопками или свайпом. Одинаковые числа складываются. Собери 2048 и попробуй побить рекорд.',
      '<div class="pad">'+['←','↑','↓','→'].map((a,i)=>btn('dir'+i,a)).join('')+'</div>'+row(btn('again','Новая партия','go')+btn('back','Отмена')))
    view.innerHTML='<div class="board tiles">'+Array.from({length:16},(_,i)=>'<div class="tile" id="tile'+i+'"></div>').join('')+'</div>'
    let a,score,previous,startPoint
    const field=$('.tiles')
    function spawn(){
      let free=a.map((v,i)=>v?-1:i).filter(i=>i>=0)
      if(free.length)a[free[Math.floor(rnd()*free.length)]]=rnd()<.9?2:4
    }
    function render(){
      let playable=false
      a.forEach((v,i)=>{
        if(!v||(i%4<3&&v===a[i+1])||v===a[i+4])playable=true
        const t=$('#tile'+i);t.textContent=v||''
        t.style.background=v?['#244d48','#28645b','#277775','#245479','#504788','#82408d','#ab416a','#b24244','#92462d','#855821','#387124'][Math.min(10,Math.log2(v)-1)]:'#173b35'
        t.style.fontSize=v>=10000?'clamp(16px,4vw,26px)':v>=1000?'clamp(20px,5vw,32px)':''
      })
      $('#back').disabled=!previous
      say((!playable?'Ходов нет · ':Math.max(...a)>=2048?'2048 собрано! · ':'')+'Счёт '+score+' · Рекорд '+record(score))
    }
    function move(dir){
      const before=a.slice(),old=score
      for(let i=0;i<4;i++){
        let indexes=[0,1,2,3].map(j=>dir===0||dir===3?4*i+j:4*j+i)
        if(dir>1)indexes.reverse()
        const vals=indexes.map(j=>a[j]).filter(Boolean),out=[]
        for(let j=0;j<vals.length;j++){
          let v=vals[j]
          if(v===vals[j+1]){v*=2;score+=v;j++}
          out.push(v)
        }
        indexes.forEach((j,k)=>a[j]=out[k]||0)
      }
      if(a.some((v,i)=>v!==before[i])){previous=[before,old];spawn();render()}
    }
    const keys=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight']
    document.onkeydown=e=>{let i=keys.indexOf(e.key);if(i>=0&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();move(i)}}
    keys.forEach((v,i)=>{const b=$('#dir'+i);b.onclick=()=>move(i);b.setAttribute('aria-label',['Влево','Вверх','Вниз','Вправо'][i])})
    field.onpointerdown=e=>{startPoint=[e.clientX,e.clientY];field.setPointerCapture(e.pointerId)}
    field.onpointerup=e=>{
      if(!startPoint)return
      const dx=e.clientX-startPoint[0],dy=e.clientY-startPoint[1];startPoint=null
      if(Math.max(Math.abs(dx),Math.abs(dy))>20)move(Math.abs(dx)>Math.abs(dy)?dx<0?0:3:dy<0?1:2)
    }
    $('#back').onclick=()=>{if(previous){[a,score]=previous;previous=null;render()}}
    function start(){a=Array(16).fill(0);score=0;previous=null;spawn();spawn();render()}
    $('#again').onclick=start;start()
  }
}
