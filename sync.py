import os,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright,TimeoutError
url="https://docs.qq.com/doc/DUGdxT0lEaUtpZXhQ"
with sync_playwright() as p:
 b=p.chromium.launch(channel="msedge" if os.name=="nt" else None)
 page=b.new_page(viewport={"width":1280,"height":2400})
 page.add_init_script("""const proto=CanvasRenderingContext2D.prototype, orig=proto.fillText;proto.fillText=function(a,x,y,...r){let c=this.canvas;let pt=new DOMPoint(x,y).matrixTransform(this.getTransform());x=pt.x;y=pt.y;if(c.width>500)(c.rows??=new Map).set(Math.round(y)+'_'+Math.round(x),[x,y,a]);return orig.call(this,a,x,y,...r)}""")
 import io
 from PIL import Image,ImageOps
 photos={}
 def photo(resp):
  if re.match(r'https://docimg\d+\.docs\.qq\.com/image/',resp.url) and resp.status==200:
   try:
    im=ImageOps.exif_transpose(Image.open(io.BytesIO(resp.body()))).convert('RGB')
    im.thumbnail((1050,900))
    buf=io.BytesIO()
    im.save(buf,'WEBP',quality=80)
    photos[resp.url]=buf.getvalue()
   except Exception:pass
 known=json.loads(Path('images.json').read_text())
 page.on('response',photo)
 page.add_init_script('window.knownImages='+json.dumps(list(known))+""";new MutationObserver(()=>{for(let el of document.querySelectorAll('.image-wrapper img[data-lazy-src]'))if(knownImages.includes(el.id))el.removeAttribute('data-lazy-src')}).observe(document,{childList:true,subtree:true})""")
 page.goto(url,wait_until="domcontentloaded")
 page.wait_for_selector(".image-wrapper")
 # The first viewport can temporarily report the end of the whole document.
 # Wait for the estimated height of the existing 807-image catalog before scanning.
 for attempt in range(2):
  try:
   page.wait_for_function("""()=>{const el=document.querySelector('[class*=hide-origin-scrollbar]');
    return el && el.scrollHeight>320000}""",timeout=90000)
   break
  except TimeoutError:
   if attempt:raise
   page.reload(wait_until="domcontentloaded")
 page.evaluate("document.querySelector('[class*=hide-origin-scrollbar]').scrollTop=0")
 page.wait_for_timeout(2500)
 print('Loaded document height:',page.evaluate("document.querySelector('[class*=hide-origin-scrollbar]').scrollHeight"),flush=True)
 rows={}
 images={}
 for i in range(750):
  page.wait_for_timeout(225)
  pos,end,items=page.evaluate("""()=>{let el=document.querySelector('[class*=hide-origin-scrollbar]'),s=el.scrollTop, out=[];
  for(let c of document.querySelectorAll('canvas'))if(c.rows&&c.isConnected&&c.getBoundingClientRect().top>-1500){
  let top=c.getBoundingClientRect().top+s, lines={};
  for(let [x,y,a] of c.rows.values())(lines[Math.round(y+top)]??=[]).push([x,a]);
  for(let y in lines)out.push([+y,lines[y].sort((a,b)=>a[0]-b[0]).map(v=>v[1]).join('').trim()])}
  for(let img of document.querySelectorAll('.image-wrapper img'))if(img.getBoundingClientRect().height>0)out.push([Math.round(img.getBoundingClientRect().top+s),'@'+img.id+'|'+(img.dataset.lazySrc||img.src)]);
  return [s,el.scrollHeight-el.clientHeight,out]}""")
  for y,t in items:
   if t.startswith('@') and '|' in t:
    key,src=t[1:].split('|',1)
    if key not in images or src.startswith('https://'):images[key]=(y,src)
   elif t:rows[y]=t
  if pos>=end-1:
   page.wait_for_timeout(1800)
   if page.evaluate("""()=>{const el=document.querySelector('[class*=hide-origin-scrollbar]');
    return el.scrollTop>=el.scrollHeight-el.clientHeight-1}"""):break
   continue
  page.evaluate("s=>document.querySelector('[class*=hide-origin-scrollbar]').scrollTop=s",pos+1650)
 else:raise RuntimeError("Scroll failed")
 page.wait_for_timeout(2500)
 # Lazy images may not have finished loading when the viewport moved.
 pending=[(k,src) for k,(_,src) in images.items() if k not in known and src not in photos]
 print('Images, new images, pending:',len(images),len(set(images)-known.keys()),len(pending),flush=True)
 for k,src in pending:
  if not re.match(r'https://docimg[0-9]+[.]docs[.]qq[.]com/image/',src):
   print('Missing public image source',k,src.split(':')[0][:10])
   continue
  for attempt in range(2):
   if src in photos:break
   page.evaluate("""async src=>{const img=new Image();img.src=src;
    await Promise.race([img.decode().catch(()=>null),new Promise(resolve=>setTimeout(resolve,12000))])}""",src)
   page.wait_for_timeout(500)
from catalog import parse,write
import hashlib
lines=[]
for y,t in sorted(list(rows.items())+[(y,'@'+key) for key,(y,src) in images.items()]):
 if t.startswith('@'):
  key=t[1:]
  if known.get(key)=='img/0.webp':continue
  if key in known:file=known[key]
  else:
   src=images[key][1]
   if src not in photos:raise RuntimeError('New photo unavailable: '+key)
   file='img/'+hashlib.sha256(photos[src]).hexdigest()[:24]+'.webp'
   Path('docs',file).write_bytes(photos[src])
  lines.append('@'+file)
 elif t.startswith(('昵称','车型','车车型')):lines.append(t)
 elif lines and not lines[-1].startswith('@'):lines[-1]+=t
print('owners, cars, images',sum(x.startswith('昵称') for x in lines),sum(x.startswith(('车型','车车型')) for x in lines),len(images),flush=True)
cars=parse(lines)
base=json.loads(Path('docs/data.js').read_text(encoding='utf8').split('=',1)[1].rsplit(',date=',1)[0])
old={x[7][0]:x for x in base if x[7]}
if len(cars)<807 or sum(x.startswith('昵称') for x in lines)<715 or sum(not x[7] for x in cars)>1 or sum(len(x[7]) for x in cars)<len(cars):raise RuntimeError('Incomplete import')
for c in cars:
 if c[4] in old:
  prev=old[c[4]]
  if prev[0]!=c[0] and prev[2]!=c[2]:raise RuntimeError('Uncertain image assignment')
  c[5]=prev[5]
assert len(set(c[5] for c in cars))==len(cars)
write(cars,'docs')
