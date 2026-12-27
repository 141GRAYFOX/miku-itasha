// Single-file export. The only canvas in memory is one row (two for the preview).
function longExport({download,source,back,clear}){
 const modal=$('#poster'),proof=$('#proof'),status=$('#exportStatus'),working=$('#working')
 const go=$('#generate'),stop=$('#stopLong'),progress=$('#longProgress')
 const across=$('#across'),quality=$('#quality'),every=$('#every'),fit=$('#fit'),info=$('#info')
 const pages=$('#byPage'),single=$('#together')
 const controls=[across,quality,every,fit,info]
 let active=false,serialJob=0,running=false,result=null,worker=null,cancelPending=null
 const lock=v=>{pages.disabled=single.disabled=v}
 function busy(v){
  running=v;lock(v)
  for(const el of controls)el.disabled=v
  go.hidden=v;stop.hidden=progress.hidden=!v
 }
 function halt(){
  serialJob++
  if(worker)worker.terminate()
  worker=null
  cancelPending?.(Error('cancelled'));cancelPending=null
  result=null;busy(false)
 }
 function mode(value){
  halt();active=value;modal.classList.toggle('long',value)
  single.setAttribute('aria-pressed',value);pages.setAttribute('aria-pressed',!value)
  for(const sel of ['#longCols','#longOptions','#longControls','#longHelp'])$(sel).hidden=!value
  for(const sel of ['.pager','#onePage','#pagedHelp'])$(sel).hidden=value
  $('#columns').parentElement.hidden=value
  $('#allPages').hidden=true
 }
 function plan(){
  const {records,heading}=source()
  const cells=[]
  for(const {c,i} of records){
   const photos=every.checked?c[7]:c[7].slice(0,1)
   if(!photos.length)cells.push({c,i,src:null})
   photos.forEach((src,j)=>cells.push({c,i,src,sub:photos.length>1?(j+1)+'/'+photos.length:''}))
  }
  const count=cells.length
  const auto=count<=4?2:count<=9?3:count<=36?4:count<=120?6:count<=320?8:count<=520?10:12
  // Avoid offering column counts that exceed common JPEG decoder limits.
  for(const opt of across.options){
   const k=Number(opt.value)
   opt.disabled=k>0&&((k>count&&count>1)||Math.ceil(count/k)*Math.max(80,Math.ceil(752/k))>64728)
  }
  if(across.selectedOptions[0]?.disabled)across.value='0'
  const n=Math.min(count,Number(across.value)||auto),rows=Math.ceil(count/n)
  const heightFactor=info.checked?1:.72
  const desired=n===1?1120:Math.min(quality.value==='large'?896:704,Math.max(quality.value==='large'?704:448,Math.floor(2080/n)))
  const step=8*Math.floor(Math.min(desired*heightFactor,(65000-272)/rows,12000/n*heightFactor)/8)
  const unit=Math.floor(step/heightFactor)
  const W=n*unit+48,H=192+rows*step+80
  if(step<80||W<800)throw Error('当前列数太少，请选择自动或增加每行格数。')
  return {cells,n,rows,unit,step,W,H,heading,count,photos:cells.filter(v=>v.src).length,vehicles:records.length,
   labels:info.checked,cover:fit.value==='cover',large:quality.value==='large'}
 }
 function text(ctx,str,x,y,width,size,color,weight=650,right=false){
  ctx.font=weight+' '+size+'px Manrope,"PingFang SC","Microsoft YaHei",sans-serif'
  ctx.fillStyle=color;ctx.textAlign=right?'right':'left'
  const chars=Array.from(str)
  if(ctx.measureText(str).width>width){
   while(chars.length&&ctx.measureText(chars.join('')+'…').width>width)chars.pop()
   str=chars.join('')+'…'
  }
  ctx.fillText(str,x,y)
 }
 function canvasFor(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  if(!ctx)throw Error('当前设备无法创建画布，请减少列数。')
  ctx.imageSmoothingQuality='high'
  ctx.fillStyle='#09242a';ctx.fillRect(0,0,w,h)
  return ctx
 }
 function banner(ctx,p){
  const w=p.W
  ctx.fillStyle='#54f5ce';ctx.fillRect(28,34,12,54)
  ctx.fillStyle='#fc6097';ctx.fillRect(47,34,8,54)
  text(ctx,'葱痛研  /  痛车图鉴',80,83,w-430,50,'#ffffff',800)
  text(ctx,'ITASHA ARCHIVE',w-32,78,320,30,'#65f7d6',800,true)
  text(ctx,p.heading,28,151,w-460,35,'#caebe4')
  text(ctx,p.vehicles+' 条记录 · '+p.photos+' 张照片',w-32,151,410,30,'#65f7d6',700,true)
 }
 function foot(ctx,p){
  text(ctx,'141grayfox.github.io/miku-itasha',32,52,p.W-300,28,'#b5dfd8')
  text(ctx,date,p.W-32,52,230,29,'#b5dfd8',650,true)
 }
 async function load(cell,p,job){
  if(!cell.src)return null
  const local=source().files?.get(cell.src.split('/').pop())
  const path=local?URL.createObjectURL(local):p.large?highRes(cell.src):cell.src
  try{
   for(let retry=0;retry<3;retry++){
    if(job!==serialJob)throw Error('cancelled')
    const img=new Image()
    img.src=path
    try{await img.decode();return img}catch{await new Promise(r=>setTimeout(r,300*(retry+1)))}
   }
   throw Error('编号 '+serial(cell.i)+' 的照片未能加载，请检查网络或图片目录后重试。')
  }finally{if(local)URL.revokeObjectURL(path)}
 }
 function tile(ctx,p,cell,img,col){
  const {c,i,sub}=cell
  ctx.save();ctx.translate(32+col*p.unit,0)
  const ratio=p.unit/448
  ctx.scale(ratio,ratio)
  const w=432,h=304
  ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(0,0,w,p.labels?432:h,12)
  else ctx.rect(0,0,w,p.labels?432:h)
  ctx.clip();ctx.fillStyle='#173740';ctx.fillRect(0,0,w,h)
  if(img){
   const s=(p.cover?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight)
   const dw=img.naturalWidth*s,dh=img.naturalHeight*s
   ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
   ctx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);ctx.restore()
  }else text(ctx,'原册暂无配图',130,165,200,26,'#81f4d5')
  if(p.labels){
   ctx.fillStyle='#f5fcfa';ctx.fillRect(0,h,w,128)
   ctx.fillStyle='#00c4a7';ctx.fillRect(0,h,6,50)
   text(ctx,display(c[2]),16,343,sub?262:302,28,'#112e31',800)
   text(ctx,'NO. '+serial(i)+(sub?' · '+sub:''),416,341,sub?140:100,18,'#00766c',800,true)
   text(ctx,c[0]+' · '+c[1],16,382,400,22,'#40585a')
   text(ctx,display(c[3]),16,416,400,22,'#007a68',700)
  }
  ctx.restore()
 }
 async function row(ctx,p,r,job){
  const cells=p.cells.slice(r*p.n,(r+1)*p.n)
  ctx.fillStyle='#09242a';ctx.fillRect(0,0,p.W,p.step)
  for(let col=0;col<cells.length;col+=4){
   const group=cells.slice(col,col+4)
   const images=await Promise.all(group.map(cell=>load(cell,p,job)))
   if(job!==serialJob)throw Error('cancelled')
   images.forEach((img,j)=>tile(ctx,p,group[j],img,col+j))
  }
 }
 function describe(p){
  $('#scope').textContent=p.vehicles+' 条记录 · '+p.photos+' 张照片'
  $('#dimensions').textContent=p.n+' 列 × '+p.rows+' 行　'+p.W+' × '+p.H+' px'+(p.count>p.photos?' · 含 '+(p.count-p.photos)+' 个无图占位':'')
  $('#longHelp').textContent=(p.rows>2?'预览只展示前两行，导出包含全部结果。':'')+'每次导出一张 JPG。超长图建议在电脑上保存到文件，部分相册和聊天软件可能无法打开。'
 }
 async function preview(){
  if(!active||running)return
  const job=++serialJob
  result=null;clear();status.textContent='';go.textContent='生成一张 JPG';go.disabled=true
  working.textContent='正在生成预览…'
  try{
   const p=plan();describe(p)
   await document.fonts.ready
   const rows=Math.min(2,p.rows),scale=Math.min(1,1500/p.W)
   const mini=canvasFor(Math.round(p.W*scale),Math.round((192+rows*p.step+(p.rows<=2?80:0))*scale))
   mini.scale(scale,scale);banner(mini,p)
   const ctx=canvasFor(p.W,p.step)
   for(let i=0;i<rows;i++){
    await row(ctx,p,i,job)
    mini.drawImage(ctx.canvas,0,192+i*p.step)
   }
   if(p.rows<=2){mini.translate(0,192+rows*p.step);foot(mini,p)}
   const file=await new Promise(resolve=>mini.canvas.toBlob(resolve,'image/jpeg',.9))
   if(job!==serialJob)return
   proof.src=URL.createObjectURL(file);proof.hidden=false;working.textContent='';go.disabled=false
  }catch(e){if(job===serialJob){working.textContent='预览失败，点击重试';status.textContent=e.message}}
 }
 function prepareEncoder(){
  // Workers created from bundled source also work with the offline gallery.
  if(window.Worker)try{
   const src=JPEGEncoder.toString()+';const enc=new JPEGEncoder(93);onmessage=e=>{const part=enc.append(e.data.image,e.data.height);postMessage(part,[part.buffer])}'
   const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
   try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  }catch{worker=null}
  const local=worker?null:new JPEGEncoder(93)
  return async(ctx,H)=>{
   const image=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height)
   if(local)return local.append(image,H)
   return new Promise((resolve,reject)=>{
    cancelPending=reject
    worker.onmessage=e=>{cancelPending=null;resolve(e.data)}
    worker.onerror=()=>reject(Error('编码失败，请刷新页面后重试。'))
    worker.postMessage({image,height:H},[image.data.buffer])
   })
  }
 }
 go.onclick=async()=>{
  if(result){download(result,recordsName());return}
  const job=++serialJob
  busy(true);progress.value=0
  try{
   const p=plan(),append=prepareEncoder(),parts=[]
   progress.max=p.count;status.textContent='正在准备一图流…'
   const first=canvasFor(p.W,192);banner(first,p)
   parts.push(await append(first,p.H))
   const ctx=canvasFor(p.W,p.step)
   for(let r=0;r<p.rows;r++){
    if(job!==serialJob)return
    await row(ctx,p,r,job)
    if(job!==serialJob)return
    parts.push(await append(ctx,p.H))
    progress.value=Math.min(p.count,(r+1)*p.n)
    status.textContent='已生成 '+progress.value+' / '+p.count+' 格'
    await new Promise(resolve=>setTimeout(resolve,0))
   }
   if(job!==serialJob)return
   const last=canvasFor(p.W,80);foot(last,p);parts.push(await append(last,p.H))
   if(job!==serialJob)return
   result=new Blob(parts,{type:'image/jpeg'})
   go.textContent='再次下载 JPG'
   status.textContent='已生成 1 张 JPG · '+(result.size/1048576).toFixed(1)+' MB。如未自动下载，请再次点击下载。'
   download(result,recordsName())
  }catch(e){if(job===serialJob)status.textContent=e.message}
  finally{if(job===serialJob){worker?.terminate();worker=null;busy(false)}}
 }
 function recordsName(){return source().records.length+'辆_一图流.jpg'}
 stop.onclick=()=>{halt();status.textContent='已取消生成。'}
 single.onclick=()=>{if(!active){mode(true);preview()}}
 pages.onclick=()=>{if(active){mode(false);back()}}
 across.onchange=quality.onchange=every.onchange=preview
 return {get active(){return active},lock,preview,reset(){mode(false)}}
}
