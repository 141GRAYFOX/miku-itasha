const byRegion=new Map()
for(const c of cars){
 for(const v of regionListFor(c[1]))byRegion.set(v,(byRegion.get(v)||0)+1)
}
const ranked=[...byRegion].sort((a,b)=>b[1]-a[1])
const regionTotal=ranked.reduce((sum,row)=>sum+row[1],0)
document.querySelector('#regionBase').textContent='按 '+regionTotal+' 次地区收录计算，同一辆车在同一省级地区只计一次。'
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
 const end=start+n/regionTotal*100
 const gradient=palette[i]+' '+start+'% '+end+'%';start=end;return gradient
})
slices.push(palette[6]+' '+start+'% 100%')
const ring=document.querySelector('#ring')
ring.style.background='conic-gradient('+slices.join(',')+')'
ring.querySelector('b').textContent=(100*ranked.slice(0,3).reduce((n,v)=>n+v[1],0)/regionTotal).toFixed(1)+'%'
const regionList=document.querySelector('#provinces'),more=document.querySelector('#more')
function drawRegions(all){
 regionList.replaceChildren()
 for(const [i,[v,n]] of ranked.entries()){
  if(!all&&i>=6)continue
  const row=el('a'),dot=el('i');row.href=regionLink(v)
  dot.style.background=palette[Math.min(6,i)]
  row.append(dot,el('span',v),el('b',n),el('span',(100*n/regionTotal).toFixed(1)+'%'))
  row.onmouseenter=row.onfocus=()=>preview(v);regionList.append(row)
 }
 if(!all&&ranked.length>6){
  const rest=ranked.slice(6).reduce((n,item)=>n+item[1],0)
  const row=el('button'),dot=el('i');dot.style.background=palette[6]
  row.append(dot,el('span','其余地区'),el('b',rest),el('span',(100*rest/regionTotal).toFixed(1)+'%'))
  row.onclick=()=>{drawRegions(true);regionList.scrollTop=6*41}
  regionList.append(row)
 }
 more.textContent=all?'收起 ↑':'查看全部 '+ranked.length+' 个地区 ↓'
 more.setAttribute('aria-expanded',all);more.onclick=()=>drawRegions(!all)
 regionList.scrollTop=0
}
drawRegions(false)
const viewport=document.querySelector('.viewport')
const zoomIn=document.querySelector('#zoomIn'),zoomOut=document.querySelector('#zoomOut'),home=document.querySelector('#mapHome')
const fingers=new Map()
let x=0,y=0,zoom=1,drag=false,blockClick=false,origin
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
function applyView(){
 const w=viewport.clientWidth,h=viewport.clientHeight
 const halfWidth=Math.min(w,h*792/750)*zoom/2
 const halfHeight=Math.min(h,w*750/792)*zoom/2
 x=clamp(x,w*.25-halfWidth-w*zoom/2,w*.75+halfWidth-w*zoom/2)
 y=clamp(y,h*.25-halfHeight-h*zoom/2,h*.75+halfHeight-h*zoom/2)
 svg.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')'
 home.textContent=Math.round(zoom*100)+'%'
 zoomIn.disabled=zoom>=8;zoomOut.disabled=zoom<=.6
 viewport.classList.toggle('moved',zoom!==1||x!==0||y!==0)
}
function changeZoom(value,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2){
 const next=clamp(value,.6,8)
 x=cx-(cx-x)*next/zoom;y=cy-(cy-y)*next/zoom
 zoom=next;applyView()
}
function restore(){zoom=1;x=y=0;applyView()}
home.onclick=document.querySelector('#mapReset').onclick=restore
zoomIn.onclick=()=>changeZoom(zoom*1.3)
zoomOut.onclick=()=>changeZoom(zoom/1.3)
viewport.addEventListener('wheel',e=>{
 e.preventDefault()
 const r=viewport.getBoundingClientRect()
 const amount=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?r.height:1)
 changeZoom(zoom*Math.exp(-clamp(amount,-250,250)*(e.ctrlKey ? .007 : .002)),e.clientX-r.left,e.clientY-r.top)
},{passive:false})
function center(){
 const [a,b]=fingers.values(),r=viewport.getBoundingClientRect()
 return {x:(b?(a.x+b.x)/2:a.x)-r.left,y:(b?(a.y+b.y)/2:a.y)-r.top,
 distance:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0}
}
viewport.addEventListener('pointerdown',e=>{
 if(e.button!==0||fingers.size>=2)return
 if(!fingers.size){drag=false;blockClick=false}
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 origin=center()
 if(fingers.size===2){drag=true;blockClick=true}
})
viewport.addEventListener('pointermove',e=>{
 if(!fingers.has(e.pointerId))return
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const p=center(),dx=p.x-origin.x,dy=p.y-origin.y
 if(!drag&&Math.hypot(dx,dy)<5)return
 drag=true;blockClick=true
 viewport.classList.add('panning')
 if(!viewport.hasPointerCapture(e.pointerId))viewport.setPointerCapture(e.pointerId)
 x+=dx;y+=dy
 if(p.distance&&origin.distance)changeZoom(zoom*p.distance/origin.distance,p.x,p.y)
 else applyView()
 origin=p
})
// Mobile browsers can suppress the first synthetic click after a pinch.
viewport.addEventListener('pointerup',e=>{
 if(e.pointerType!=='touch'||drag||fingers.size!==1||!fingers.has(e.pointerId))return
 const link=e.target.closest('a[href]')
 if(!link||Math.hypot(e.clientX-origin.x-viewport.getBoundingClientRect().left,e.clientY-origin.y-viewport.getBoundingClientRect().top)>6)return
 blockClick=true
 location.assign(link.getAttribute('href'))
})
function releasePointer(e){
 if(!fingers.delete(e.pointerId))return
 if(fingers.size)origin=center()
 else{drag=false;viewport.classList.remove('panning')}
}
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,releasePointer)
viewport.addEventListener('pointerleave',e=>{if(!viewport.hasPointerCapture(e.pointerId))releasePointer(e)})
viewport.addEventListener('dragstart',e=>e.preventDefault())
viewport.addEventListener('click',e=>{
 if(blockClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}
},true)
viewport.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 switch(e.key){
 case '+':case '=':zoomIn.click();break
 case '-':zoomOut.click();break
 case '0':restore();break
 case 'ArrowUp':y+=45;break
 case 'ArrowDown':y-=45;break
 case 'ArrowLeft':x+=45;break
 case 'ArrowRight':x-=45;break
 default:return
 }
 e.preventDefault();applyView()
})
new ResizeObserver(restore).observe(viewport)
restore()
