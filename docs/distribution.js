const byRegion=new Map()
for(const c of cars){
 const v=region(c[1]);byRegion.set(v,(byRegion.get(v)||0)+1)
}
const ranked=[...byRegion].sort((a,b)=>b[1]-a[1])
const svg=document.querySelector('#map'),ns=svg.namespaceURI
const regionLink=v=>'index.html?region='+encodeURIComponent(v)
const levels=['#183b44','#215864','#23787d','#219c93','#25cdb1','#74ffe1']
const anchors={'北京':[522,190],'天津':[565,231],'上海':[638,330],'香港':[562,485],'澳门':[436,475],'台湾':[610,446],'海南':[457,519],'重庆':[422,360],'河北':[521,242],'内蒙古':[422,195],'甘肃':[290,210],'江苏':[577,296],'黑龙江':[672,100],'辽宁':[616,194],'广东':[501,444],'山东':[555,265],'浙江':[581,361],'福建':[557,407]}
function part(tag,attr){
 const n=document.createElementNS(ns,tag)
 for(const [k,v] of Object.entries(attr))n.setAttribute(k,v)
 return n
}
const paths=new Map(),labels=[]
function preview(v){
 const n=byRegion.get(v)||0
 document.querySelector('#loc').textContent=v+' · '+n+' 条'
 const visit=document.querySelector('#visit')
 visit.href=regionLink(v);visit.textContent=n?'查看车辆 ↗':'暂无收录';visit.hidden=!n
 for(const [key,path] of paths)path.classList.toggle('chosen',key===v)
}
for(const [v,d,center] of boundaries){
 const n=byRegion.get(v)||0
 const color=levels[[1,6,16,40,90].filter(limit=>n>=limit).length]
 const path=part('path',{d,fill:color,'fill-rule':'evenodd'})
 if(!v){path.setAttribute('fill','#698891');svg.append(path);continue}
 const g=part('a',{'aria-label':v+' '+n+' 条'})
 if(n)g.setAttribute('href',regionLink(v))
 g.append(path);paths.set(v,path)
 g.onmouseenter=g.onfocus=()=>preview(v)
 svg.append(g)
 const [x,y]=anchors[v]||center
 const text=part('text',{x,y,'text-anchor':'middle'})
 text.textContent=v
 if(['北京','天津','上海','香港','澳门','台湾','海南'].includes(v)){
  labels.push(part('line',{x1:center[0],y1:center[1],x2:x,y2:y-5,stroke:'#83cfc7','stroke-width':1.3}))
 }
 const tap=part('a',{'aria-label':v+' '+n+' 条',tabindex:-1})
 if(n)tap.setAttribute('href',regionLink(v))
 tap.onmouseenter=()=>preview(v);tap.append(text);labels.push(tap)
}
svg.append(...labels);preview(ranked[0][0])
const palette=['#00ac97','#5686ef','#f45c95','#ffb458','#905ddb','#4aabbf','#a9c7c5']
let start=0
const slices=ranked.slice(0,6).map(([,n],i)=>{
 const end=start+n/cars.length*100
 const gradient=palette[i]+' '+start+'% '+end+'%';start=end;return gradient
})
slices.push(palette[6]+' '+start+'% 100%')
const ring=document.querySelector('#ring')
ring.style.background='conic-gradient('+slices.join(',')+')'
ring.querySelector('b').textContent=(100*ranked.slice(0,3).reduce((n,v)=>n+v[1],0)/cars.length).toFixed(1)+'%'
const regionList=document.querySelector('#provinces'),more=document.querySelector('#more')
function drawRegions(all){
 regionList.replaceChildren()
 for(const [i,[v,n]] of ranked.entries()){
  if(!all&&i>=6)continue
  const row=el('a'),dot=el('i');row.href=regionLink(v)
  dot.style.background=palette[Math.min(6,i)]
  row.append(dot,el('span',v),el('b',n),el('span',(100*n/cars.length).toFixed(1)+'%'))
  row.onmouseenter=row.onfocus=()=>preview(v);regionList.append(row)
 }
 if(!all&&ranked.length>6){
  const rest=ranked.slice(6).reduce((n,item)=>n+item[1],0)
  const row=el('button'),dot=el('i');dot.style.background=palette[6]
  row.append(dot,el('span','其余地区'),el('b',rest),el('span',(100*rest/cars.length).toFixed(1)+'%'))
  row.onclick=()=>{drawRegions(true);regionList.scrollTop=6*41}
  regionList.append(row)
 }
 more.textContent=all?'收起 ↑':'查看全部 '+ranked.length+' 个地区 ↓'
 more.setAttribute('aria-expanded',all);more.onclick=()=>drawRegions(!all)
 regionList.scrollTop=0
}
drawRegions(false)
const zoomMap=document.querySelector('#mapZoom'),viewport=document.querySelector('.viewport')
zoomMap.onclick=()=>{
 const on=viewport.classList.toggle('magnified')
 zoomMap.setAttribute('aria-pressed',on)
 zoomMap.textContent=on?'－ 还原地图':'＋ 放大地图'
 viewport.scrollTop=(viewport.scrollHeight-viewport.clientHeight)*.38
 viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)*.65
}
