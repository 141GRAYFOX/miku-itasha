(() => {
 const palettes=[['葱绿','#0a262d','#64f9d7','#f84991'],['黑金','#14151c','#ffdb87','#c98b33'],['樱粉','#441c39','#ffa5d1','#71ffdd'],['冰蓝','#102953','#91eaff','#a8abff'],['竞速红','#201a21','#ff6049','#ffc839']];
 const modal=$('#printDialog'),preview=$('#printPreview'),msg=$('#printLoad'),save=$('#savePrint'),file=$('#offlinePhoto'),picks=$('#printPicks'),MAX=6;
 let style=0,car=null,options=[],order=[],objectURL,job=0,serialLocal=0;
 function clean(){if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;preview.removeAttribute('src');preview.hidden=true;save.disabled=true}
 function releaseOptions(){for(const o of options)if(o.thumb)URL.revokeObjectURL(o.thumb);for(const img of picks.querySelectorAll('img'))GalleryMedia.unwatch(img);options=[];order=[];picks.replaceChildren()}
 function rectangle(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function cells(n){
  const W=1440,H=1030,top=190,g=12;
  if(n===1)return [{x:0,y:top,w:W,h:H}];
  const rows=n===2?[1,1]:n===3?[1,2]:n===4?[2,2]:n===5?[2,3]:[2,2,2];
  const heights=n===3?[610,H-g-610]:rows.map((_,i)=>{const h=H-g*(rows.length-1);return Math.floor(h*(i+1)/rows.length)-Math.floor(h*i/rows.length)});
  let y=top;const out=[];
  rows.forEach((cols,r)=>{const w=W-g*(cols-1);for(let i=0;i<cols;i++){const a=Math.floor(w*i/cols),b=Math.floor(w*(i+1)/cols);out.push({x:a+i*g,y,w:b-a,h:heights[r]})}y+=heights[r]+g});
  return out;
 }
 function drawPhoto(ctx,photo,cell,fit){
  const {x,y,w,h}=cell,scale=(fit?Math.min:Math.max)(w/photo.naturalWidth,h/photo.naturalHeight),dw=photo.naturalWidth*scale,dh=photo.naturalHeight*scale;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  rectangle(ctx,x,y,w,h,'#061116');ctx.imageSmoothingQuality='high';
  ctx.drawImage(photo,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
 }
 function controls(){
  for(const img of picks.querySelectorAll('img'))GalleryMedia.unwatch(img);
  picks.replaceChildren();
  $('#printCount').textContent=order.length+' / '+MAX;
  for(const o of options){
   const i=order.indexOf(o.key),box=node('div','');box.className='printPick'+(i>=0?' chosen':'');
   const choose=node('button','');choose.type='button';choose.className='printChoose';choose.setAttribute('aria-pressed',i>=0);choose.setAttribute('aria-label',o.label+(i>=0?' 已选 '+(i+1):' 未选'));
   const pic=new Image();pic.alt=o.label;
   if(o.file){if(!o.thumb)o.thumb=URL.createObjectURL(o.file);pic.src=o.thumb}
   else GalleryMedia.watch(pic,o.src);
   const caption=node('span',o.label);choose.append(pic,caption);
   if(i>=0){const badge=node('b',String(i+1));badge.className='printIndex';choose.append(badge)}
   choose.onclick=()=>{
    if(order.includes(o.key))order=order.filter(k=>k!==o.key);
    else if(order.length<MAX)order.push(o.key);
    else{msg.textContent='最多选择 '+MAX+' 张照片。';return}
    changed();
   };
   box.append(choose);
   if(i>=0){const bar=node('div','');bar.className='printOrder';
    const move=(label,dir)=>{const b=node('button',label);b.type='button';b.disabled=i+dir<0||i+dir>=order.length;b.onclick=()=>{[order[i],order[i+dir]]=[order[i+dir],order[i]];changed()};return b};
    bar.append(move('前移',-1),move('后移',1));box.append(bar);
   }
   if(o.file){const remove=node('button','移除本机图');remove.type='button';remove.className='printRemove';remove.onclick=()=>{if(o.thumb)URL.revokeObjectURL(o.thumb);options=options.filter(x=>x.key!==o.key);order=order.filter(k=>k!==o.key);changed()};box.append(remove)}
   picks.append(box);
  }
 }
 function changed(){controls();build()}
 async function load(o){return o.file?GalleryMedia.decodeFile(o.file):GalleryMedia.decode(o.src,{prefer:'full',forceFull:$('#printForceHD').checked})}
 async function build(){
  const request=++job;clean();
  if(!car)return;
  if(!order.length){msg.textContent=location.protocol==='file:'?'离线海报请添加本机照片。':'请至少选择一张图。';return}
  const chosen=order.map(k=>options.find(o=>o.key===k)).filter(Boolean);
  if(!chosen.length)return;
  msg.textContent='正在准备照片…';
  const [,bg,ink,accent]=palettes[style],[name,area,model,theme,,id]=car;
  const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=1920;
  const ctx=canvas.getContext('2d'),rect=(...a)=>rectangle(ctx,...a);
  function label(str,x,y,width,size,color,weight=750,italic=false){
   do{ctx.font=(italic?'italic ':'')+weight+' '+size+'px Manrope,"PingFang SC","Microsoft YaHei",sans-serif';size-=2}while(size>30&&ctx.measureText(str).width>width);
   const letters=Array.from(str);while(letters.length>1&&ctx.measureText(letters.join('')).width>width)letters.splice(-2,2,'…');
   ctx.fillStyle=color;ctx.fillText(letters.join(''),x,y);
  }
  try{
   await document.fonts.ready;if(request!==job)return;
   rect(0,0,1440,1920,bg);ctx.save();ctx.transform(1,0,-.28,1,0,0);
   for(let i=0;i<3;i++)rect(108+i*34,64,23,68,i===2?accent:ink);
   ctx.restore();
   label('葱痛研',212,124,245,66,'white',800,true);
   label('ITASHA ARCHIVE',480,119,560,42,ink,800,true);
   label('NO. '+serial(numbers.get(id)-1),1092,126,298,62,'white',800,true);
   // Single-image stage keeps the exact original dimensions and fill/fit behavior.
   if(chosen.length>1)rect(0,190,1440,1030,bg);
   const layout=cells(chosen.length);
   for(let i=0;i<chosen.length;i++){
    if(request!==job)return;
    msg.textContent='正在加载 '+(i+1)+' / '+chosen.length+' 张照片…';
    const photo=await load(chosen[i]);if(request!==job)return;
    if(photo.naturalWidth*photo.naturalHeight>48000000)throw Error('照片分辨率超出浏览器安全范围');
    drawPhoto(ctx,photo,layout[i],$('#fullPic').checked);
   }
   rect(0,1220,1120,12,ink);rect(1120,1220,320,12,accent);
   label(display(model),70,1384,1290,114,'white',800,true);
   label(display(theme),72,1495,1280,64,ink,800);
   rect(72,1554,1296,2,'#ffffff48');
   if($('#showDriver').checked){label(name,72,1665,932,62,'white');label(area,74,1744,925,45,ink)}
   else label('MIKU  /  ITASHA',72,1715,915,72,ink,800,true);
   label('141GRAYFOX.GITHUB.IO / MIKU-ITASHA',72,1845,915,32,'white',650);
   const code=qrcode(0,'M');code.addData('https://141grayfox.github.io/miku-itasha/#'+id);code.make();
   const n=code.getModuleCount(),cell=Math.floor(282/(n+8)),side=(n+8)*cell,x=1368-side,y=1860-side;
   rect(x,y,side,side,'white');
   for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(code.isDark(i,j))rect(x+(j+4)*cell,y+(i+4)*cell,cell,cell,'#061b20');
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));if(request!==job)return;
   if(!blob)throw Error('未生成图片');
   objectURL=URL.createObjectURL(blob);preview.src=objectURL;preview.hidden=false;msg.textContent='';save.disabled=false;
  }catch{if(request===job)msg.textContent='生成失败。请检查网络与本机图片；离线时可直接选择本机高清照片。'}
  finally{canvas.width=canvas.height=1}
 }
 for(const [i,[name,,ink]] of palettes.entries()){
  const button=node('button',name);button.type='button';button.style.setProperty('--swatch',ink);button.setAttribute('aria-pressed',i===0);
  button.onclick=()=>{style=i;for(const b of $('#palettes').children)b.setAttribute('aria-pressed',b===button);build()};$('#palettes').append(button);
 }
 $('#makePrint').onclick=()=>{
  clean();releaseOptions();car=selected;serialLocal=0;$('#printForceHD').checked=false;
  options=car[7].map((src,i)=>({key:'catalog-'+i,src,label:'图鉴照片 '+(i+1)}));
  // Offline Pages previously required the user to select actual files because
  // file:// images may taint a canvas; keep that behavior, with multi-select.
  if(location.protocol!=='file:'&&options.length)order=[options[Math.min(photoIndex,options.length-1)].key];
  modal.showModal();modal.scrollTop=0;controls();build();
 };
 file.onchange=()=>{
  const remaining=MAX-order.length;
  const locals=options.filter(o=>o.file).length;
  const allowed=Math.min(remaining,MAX-locals),files=[...file.files].filter(f=>f.size<=20*1048576&&(f.type.startsWith('image/')||/\.(?:png|jpe?g|webp|gif|bmp)$/i.test(f.name)));
  for(const f of files.slice(0,Math.max(0,allowed))){const key='local-'+(++serialLocal);options.push({key,file:f,label:'本机照片 '+serialLocal});order.push(key)}
  file.value='';if(!files.length){msg.textContent='请选择不超过 20 MiB 的可用图片。';return}if(allowed<1){msg.textContent='请先取消选择或移除本机图片。';return}changed();
 };
 $('#fullPic').onchange=$('#showDriver').onchange=$('#printForceHD').onchange=build;
 save.onclick=()=>{if(!objectURL||!car)return;const link=node('a','');link.href=objectURL;link.download='葱痛研_'+serial(numbers.get(car[5])-1)+'_'+palettes[style][0]+'.jpg';document.body.append(link);link.click();link.remove()};
 $('#exitPrint').onclick=()=>modal.close();
 modal.onclose=()=>{job++;clean();releaseOptions();car=null;file.value=''};
})();
