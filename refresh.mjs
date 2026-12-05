import fs from 'node:fs'
const day=Math.floor((Date.now()+10800000)/86400000)
const weeks=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))
if(!Array.isArray(weeks)||weeks.length<50) throw Error('Invalid calendar')
const cells=weeks.flatMap((w,i)=>w.contributionDays.map(d=>[i,new Date(d.date+'T00:00:00Z').getUTCDay(),d.contributionCount]))
const W=weeks.length*18+22
const pos=([x,y])=>[20+x*18,20+y*18]
let path=[],dist=0,visits=new Map()
for(let x=0;x<weeks.length;x++){
 let active=cells.filter(c=>c[0]===x&&c[2]>0).map(c=>c[1])
 let prev=path.at(-1)?.[1]??3
 let bounds=active.length?[Math.min(...active),Math.max(...active)]:[prev,prev]
 if(Math.abs(prev-bounds[0])>Math.abs(prev-bounds[1]))bounds.reverse()
 for(let target of [prev,...bounds]){let y=path.at(-1)?.[1]??prev
 if(path.at(-1)?.[0]!==x)path.push([x,y])
 while(y!==target){y+=Math.sign(target-y);path.push([x,y])}}
}
path.forEach((p,i)=>visits.set(p.join(),i))
let d='M'+path.map(p=>pos(p).join(' ')).join('L')
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="148" viewBox="0 0 '+W+' 148"><title>Календарь вкладов GitHub · novaeKH</title><rect width="100%" height="100%" rx="14" fill="#10132f"/>'
let rules=''
cells.forEach(([x,y,n],i)=>{let [cx,cy]=pos([x,y]),v=visits.get([x,y].join()),c=n>9?'#ff8ad9':n>5?'#bd7cff':n>2?'#687bff':n?'#387fc4':'#222746'
svg+='<rect x="'+(cx-7)+'" y="'+(cy-7)+'" width="14" height="14" rx="3" fill="'+c+'" class="s'+i+'"/>'
if(n&&v!==undefined){let t=4+v/(path.length-1)*86;rules+='.s'+i+'{animation:e'+i+' 19s infinite}@keyframes e'+i+'{0%,'+t.toFixed(2)+'%,100%{opacity:1}'+(t+1).toFixed(2)+'%,94%{opacity:.16}}'}})
for(let i=5;i>=0;i--){let t=i*.96;svg+='<path d="'+d+'" pathLength="100" stroke="'+(i?'#51efff':'#ffffff')+'" stroke-width="'+(12-i*.85)+'" stroke-linecap="round" fill="none" stroke-dasharray=".04 110" opacity="0" class="p'+i+'"/>'
rules+='.p'+i+'{animation:m'+i+' 19s linear infinite}@keyframes m'+i+'{0%,'+(3+t)+'%,100%{opacity:0;stroke-dashoffset:0}'+(4+t)+'%{opacity:1;stroke-dashoffset:0}'+(90+t)+'%{opacity:1;stroke-dashoffset:-100}'+(91+t)+'%{opacity:0;stroke-dashoffset:-100}}'}
svg+='<style>@media(prefers-reduced-motion:no-preference){'+rules+'}</style></svg>'
fs.writeFileSync('assets/calendar.svg',svg+'\n')
const a=10+(day*7)%31,b=3+(day*5)%13,c=5+day%15,total=100+a+b+c
const pct=x=>(100*x).toFixed(1).replace('.',',')+'%'
const tasks=[
['Скрининг','Из '+total+' объектов модель пометила '+(a+b)+' как положительные. Из них '+a+' действительно положительные. Ещё '+c+' положительных объектов модель пропустила. Чему равна полнота?','Recall = '+a+' / ('+a+' + '+c+') = **'+pct(a/(a+c))+'**. В знаменатель входят все настоящие положительные объекты.'],
['Ранжирование','В первой пятёрке рекомендаций релевантны позиции 2 и 4. Всего у пользователя '+c+' релевантных объектов. Чему равны Precision@5 и Recall@5?','Precision@5 = 2/5 = **40%**. Recall@5 = 2/'+c+' = **'+pct(2/c)+'**.'],
['Градиентный спуск','Минимизируем f(x) = x². Начинаем в точке x = '+a+', шаг равен 0,1. Где окажемся через одно обновление?','Производная равна 2x. Новая координата равна '+a+' − 0,1 × '+2*a+' = **'+(.8*a).toFixed(1).replace('.',',')+'**.'],
['Кластеризация','В кластер попали три точки на прямой — '+b+', '+a+' и '+(a+c)+'. Куда K-Means перенесёт центр?','В среднее арифметическое координат, то есть **'+((b+2*a+c)/3).toFixed(2).replace('.',',')+'** с округлением до сотых.'],
['Вероятность','Вероятность успеха в одной попытке — '+a+'%. Чему равна вероятность хотя бы одного успеха за две независимые попытки?','Вычтем вероятность двух неудач из единицы. Получим 1 − (1 − '+a+'/100)² ≈ **'+pct(1-(1-a/100)**2)+'**.'],
['Дисбаланс классов','В выборке 1000 примеров, из них '+a+' положительных. Модель всегда предсказывает отрицательный класс. Каковы accuracy и recall положительного класса?','Accuracy = **'+pct(1-a/1000)+'**, но recall = **0%**. Модель пропустила все положительные примеры.'],
['Эксперимент','Конверсия выросла с '+b+'% до '+(b+2)+'%. Какой прирост получился в процентных пунктах и в относительных процентах?','Абсолютный прирост — **2 п. п.** Относительный — 2 / '+b+' ≈ **'+pct(2/b)+'**.']]
let [topic,q,answer]=tasks[day%tasks.length],readme=fs.readFileSync('README.md','utf8').replaceAll('\r','')
if(!readme.includes('<!-- daily -->'))throw Error('Daily section missing')
fs.writeFileSync('README.md',readme.replace(/<!-- daily -->[\s\S]*?<!-- enddaily -->/,'<!-- daily -->\n**'+topic+'** · '+q+'\n\n<details>\n<summary>Показать решение</summary>\n\n'+answer+'\n\n</details>\n<!-- enddaily -->'))

