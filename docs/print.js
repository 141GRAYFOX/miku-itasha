(()=>{
const palettes=[
 ['葱绿','#0a262d','#64f9d7','#f84991'],['黑金','#14151c','#ffdb87','#c98b33'],
 ['樱粉','#441c39','#ffa5d1','#71ffdd'],['冰蓝','#102953','#91eaff','#a8abff'],['竞速红','#201a21','#ff6049','#ffc839']
]
const modal=$('#printDialog'),preview=$('#printPreview'),msg=$('#printLoad'),save=$('#savePrint'),file=$('#offlinePhoto')
let style=0,photo,objectURL,job=0
function clean(){
 if(objectURL)URL.revokeObjectURL(objectURL)
 objectURL=null;preview.hidden=true;save.disabled=true
}
function rectangle(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
async function build(){
 const request=++job
 clean()
 if(!photo)return
 msg.textContent='正在绘制…'
 const [,bg,ink,accent]=palettes[style]
 const [name,area,model,theme,,id]=selected
 const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=1920
 const ctx=canvas.getContext('2d')
 const rect=(...args)=>rectangle(ctx,...args)
 function label(str,x,y,width,size,color,weight=750,italic=false){
  do{ctx.font=(italic?'italic ':'')+weight+' '+size+'px Manrope,"PingFang SC","Microsoft YaHei",sans-serif';size-=2}while(size>30&&ctx.measureText(str).width>width)
  const letters=Array.from(str)
  while(letters.length>1&&ctx.measureText(letters.join('')).width>width)letters.splice(-2,2,'…')
  ctx.fillStyle=color;ctx.fillText(letters.join(''),x,y)
 }
 try{
  await document.fonts.ready
  if(request!==job)return
  rect(0,0,1440,1920,bg)
  ctx.save();ctx.transform(1,0,-.28,1,0,0)
  for(let i=0;i<3;i++)rect(108+i*34,64,23,68,i===2?accent:ink)
  ctx.restore()
  label('葱痛研',212,124,245,66,'white',800,true)
  label('ITASHA ARCHIVE',480,119,560,42,ink,800,true)
  label('NO. '+serial(numbers.get(id)-1),1092,126,298,62,'white',800,true)
  const W=1440,H=1030,top=190
  const sc=($('#fullPic').checked?Math.min:Math.max)(W/photo.naturalWidth,H/photo.naturalHeight)
  const w=photo.naturalWidth*sc,h=photo.naturalHeight*sc
  ctx.save();ctx.beginPath();ctx.rect(0,top,W,H);ctx.clip()
  rect(0,top,W,H,'#061116')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(photo,(W-w)/2,top+(H-h)/2,w,h)
  ctx.restore()
  rect(0,1220,1120,12,ink);rect(1120,1220,320,12,accent)
  label(display(model),70,1384,1290,114,'white',800,true)
  label(display(theme),72,1495,1280,64,ink,800)
  rect(72,1554,1296,2,'#ffffff48')
  if($('#showDriver').checked){
   label(name,72,1665,932,62,'white')
   label(area,74,1744,925,45,ink)
  }else label('MIKU  /  ITASHA',72,1715,915,72,ink,800,true)
  label('141GRAYFOX.GITHUB.IO / MIKU-ITASHA',72,1845,915,32,'white',650)
  const code=qrcode(0,'M')
  code.addData('https://141grayfox.github.io/miku-itasha/#'+id);code.make()
  const n=code.getModuleCount(),cell=Math.floor(282/(n+8)),side=(n+8)*cell
  const x=1368-side,y=1860-side
  rect(x,y,side,side,'white')
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(code.isDark(i,j))rect(x+(j+4)*cell,y+(i+4)*cell,cell,cell,'#061b20')
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
  if(request!==job)return
  if(!blob)throw Error()
  objectURL=URL.createObjectURL(blob);preview.src=objectURL;preview.hidden=false;msg.textContent='';save.disabled=false
 }catch{if(request===job)msg.textContent='生成失败，请关闭后重试。'}
}
for(const [i,[name,,ink]] of palettes.entries()){
 const button=node('button',name);button.style.setProperty('--swatch',ink);button.setAttribute('aria-pressed',i===0)
 button.onclick=()=>{style=i;for(const b of $('#palettes').children)b.setAttribute('aria-pressed',b===button);build()}
 $('#palettes').append(button)
}
async function load(src){
 const request=++job
 msg.textContent='加载高清照片…'
 const img=new Image();img.src=src
 try{await img.decode();if(request===job){photo=img;build()}}
 catch{if(request===job)msg.textContent='照片未加载，请检查网络后重试。'}
}
$('#makePrint').onclick=()=>{
 clean();modal.showModal();modal.scrollTop=0
 file.hidden=location.protocol!=='file:'
 if(!file.hidden){msg.textContent='请选择 hd 文件夹内的 '+selected[7][photoIndex].split('/').pop();return}
 load(highRes(selected[7][photoIndex]))
}
file.onchange=async()=>{if(file.files[0]){const src=URL.createObjectURL(file.files[0]);await load(src);URL.revokeObjectURL(src)}}
$('#fullPic').onchange=$('#showDriver').onchange=build
save.onclick=()=>{
 if(!objectURL)return
 const link=node('a','');link.href=objectURL;link.download='葱痛研_'+serial(numbers.get(selected[5])-1)+'_'+palettes[style][0]+'.jpg'
 document.body.append(link);link.click();link.remove()
}
$('#exitPrint').onclick=()=>modal.close()
modal.onclose=()=>{job++;photo=null;clean();file.value=''}
})()
