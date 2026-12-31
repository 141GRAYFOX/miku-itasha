(()=>{
const modal=$('#poster'),proof=$('#proof'),cols=$('#columns'),fit=$('#fit'),info=$('#info')
const status=$('#exportStatus'),one=$('#onePage'),all=$('#allPages'),prev=$('#backPage'),next=$('#forwardPage')
let records=[],page=0,total=0,token=0,blob=null,heading='',files=null
const continuous=longExport({download,source:()=>({records,heading,files}),back:()=>{page=0;preview()},clear:()=>{++token;release()}})
const size=()=>+cols.value*4
const pad=n=>String(n).padStart(3,'0')
function download(file,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download='葱痛研_'+date+'_'+name
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
const pageForce=$('#pageForce')
async function imageFor(c){
 if(!c[7].length)return null
 const local=files?.get(c[4].split('/').pop())
 try{return local?await GalleryMedia.decodeFile(local):await GalleryMedia.decode(c[4],{prefer:'full',forceFull:pageForce.checked})}
 catch{throw Error('照片加载失败，请检查网络或图片目录后重试。')}
}
async function paint(pageIndex,job){
 const part=records.slice(pageIndex*size(),(pageIndex+1)*size())
 const n=Math.min(+cols.value,part.length),rows=Math.ceil(part.length/n)
 const w=n===1?1160:Math.floor(2120/n)-20,h=Math.round(w*.7),step=h+(info.checked?206:20)
 const canvas=document.createElement('canvas')
 const W=canvas.width=80+n*(w+20)-20,H=canvas.height=210+step*rows+80
 const ctx=canvas.getContext('2d',{alpha:false})
 ctx.imageSmoothingQuality='high'
 const rect=(x,y,b,l,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,b,l)}
 function text(value,x,y,max,px,color,weight=600,right=false){
  ctx.font=weight+' '+px+'px Manrope,"PingFang SC","Microsoft YaHei",sans-serif'
  ctx.textAlign=right?'right':'left';ctx.fillStyle=color
  const chars=Array.from(value)
  if(ctx.measureText(value).width>max){
   while(chars.length&&ctx.measureText(chars.join('')+'…').width>max)chars.pop()
   value=chars.join('')+'…'
  }
  ctx.fillText(value,x,y)
 }
 rect(0,0,W,H,'#0a2228')
 rect(40,38,12,58,'#48efce');rect(60,38,7,58,'#ff528f')
 text('葱痛研  /  痛车图鉴',92,90,W-470,58,'white',800)
 text('ITASHA  ARCHIVE',W-40,82,370,33,'#61fadd',800,true)
 text(heading,40,161,W-440,37,'#c6eee9')
 text('共 '+records.length+' 辆   ·   '+(pageIndex+1)+' / '+total,W-40,161,385,34,'#62f5d6',700,true)
 for(let start=0;start<part.length;start+=3){
  if(job!==token)throw Error('cancel')
  const chunk=part.slice(start,start+3)
  const photos=await Promise.all(chunk.map(({c})=>imageFor(c)))
  if(job!==token)throw Error('cancel')
  chunk.forEach(({c,i},j)=>{
   const img=photos[j],k=start+j,x=40+(k%n)*(w+20),y=210+Math.floor(k/n)*step
   ctx.save();ctx.beginPath()
   if(ctx.roundRect)ctx.roundRect(x,y,w,h+(info.checked?186:0),19)
   else ctx.rect(x,y,w,h+(info.checked?186:0))
   ctx.clip();rect(x,y,w,h,'#1b373c')
   if(img){
    const sc=(fit.value==='cover'?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight)
    const dw=img.naturalWidth*sc,dh=img.naturalHeight*sc
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
    ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore()
   }else text('原册暂无配图',x+28,y+h/2,w-56,36,'#72e6d3')
   if(info.checked){
    rect(x,y+h,w,186,'#f6fbfa')
    rect(x,y+h,9,73,'#0ac2a5')
    text(display(c[2]),x+24,y+h+51,w-174,37,'#112e32',800)
    text('NO. '+serial(i),x+w-21,y+h+49,126,27,'#007b6c',800,true)
    text(c[0]+'  ·  '+c[1],x+24,y+h+105,w-48,30,'#3b5557')
    text(display(c[3]),x+24,y+h+155,w-48,30,'#007866',700)
   }
   ctx.restore()
  })
 }
 text('141grayfox.github.io/miku-itasha',40,H-33,W-365,29,'#a4c9c7')
 text(date,W-40,H-33,295,29,'#a4c9c7',600,true)
 try{
  const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95))
  if(!file)throw Error('生成失败，请减少每行车辆数后重试。')
  return file
 }finally{canvas.width=canvas.height=1}
}
function release(){
 if(proof.src.startsWith('blob:'))URL.revokeObjectURL(proof.src)
 proof.removeAttribute('src');proof.hidden=true;blob=null
}
function controls(busy){
 for(const el of [cols,fit,info,pageForce])el.disabled=busy
 prev.disabled=busy||page===0;next.disabled=busy||page===total-1
 one.disabled=busy||!blob;all.disabled=busy||!blob;all.hidden=total<=1
}
async function preview(){
 if(continuous.active)return continuous.preview()
 const job=++token
 total=Math.ceil(records.length/size())
 $('#pageNo').textContent='第 '+(page+1)+' / '+total+' 页'
 $('#scope').textContent=records.length+' 辆车 · '+total+' 张拼图'
 release();controls(false);status.textContent='';$('#working').textContent='正在生成预览…'
 try{
  await document.fonts.ready
  const file=await paint(page,job)
  if(job!==token)return
  blob=file;proof.src=URL.createObjectURL(blob);proof.hidden=false;controls(false)
 }catch(e){
  if(job===token){status.textContent=e.message;$('#working').textContent='点击重试';return}
 }
 if(job===token)$('#working').textContent=''
}
$('#working').onclick=()=>{if(!blob)preview()}
function start(){
 page=0;cols.value=records.length<=4?'2':records.length<=9?'3':'4'
 heading=[ownerCar?.[0],tag,only?'我的收藏':'',province,groupLabel,a.value,t.value,exact,q.value.trim(),...fieldLabels].filter(Boolean).join(' · ')||'全部收录'
 $('#conditions').textContent=heading
 continuous.reset();modal.showModal();modal.scrollTop=0
 if(location.protocol==='file:'&&!files){
  $('#working').textContent='离线导出需要选择解压后的 hd 文件夹'
  controls(true);continuous.lock(true)
  const input=document.createElement('input');input.type='file';input.webkitdirectory=true
  status.replaceChildren(input)
  input.onchange=()=>{continuous.lock(false);files=new Map([...input.files].map(f=>[f.name,f]));preview()}
  return
 }
 preview()
}
$('#exportGrid').onclick=()=>{
 cancelAnimationFrame(frame);render()
 records=lastIds?lastIds.split(',').map(id=>({c:byId(id),i:numbers.get(id)-1})):[]
 if(records.length)start()
}
$('#quitPoster').onclick=()=>modal.close()
modal.onclose=()=>{continuous.reset();token++;release();controls(false);status.replaceChildren()}
cols.onchange=()=>{page=0;preview()};fit.onchange=info.onchange=pageForce.onchange=preview
prev.onclick=()=>{page--;preview()};next.onclick=()=>{page++;preview()}
one.onclick=()=>download(blob,pad(page+1)+'.jpg')
all.onclick=async()=>{
 continuous.lock(true)
 const job=++token,archive={}
 controls(true)
 try{
  for(let i=0;i<total;i++){
   if(job!==token)return
   status.textContent='正在打包 '+(i+1)+' / '+total+'，关闭窗口可取消'
   const file=i===page?blob:await paint(i,job)
   archive['itasha_'+pad(i+1)+'.jpg']=new Uint8Array(await file.arrayBuffer())
   await new Promise(resolve=>setTimeout(resolve,10))
  }
  if(job!==token)return
  download(new Blob([fflate.zipSync(archive,{level:0})],{type:'application/zip'}),records.length+'辆.zip')
  status.textContent='已生成 '+total+' 张拼图，已请求下载。'
 }catch(e){if(job===token)status.textContent=e.message}
 finally{if(job===token){controls(false);continuous.lock(false)}}
}
})()
