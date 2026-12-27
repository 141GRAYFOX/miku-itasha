import os,json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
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
 page.on('response',photo)
 page.goto(url,wait_until="domcontentloaded")
 page.wait_for_selector(".image-wrapper")
 page.wait_for_timeout(8000)
 rows={}
 for i in range(750):
  page.wait_for_timeout(750)
  pos,end,items=page.evaluate("""()=>{let el=document.querySelector('[class*=hide-origin-scrollbar]'),s=el.scrollTop, out=[];
  for(let c of document.querySelectorAll('canvas'))if(c.rows&&c.isConnected&&c.getBoundingClientRect().top>-1500){
  let top=c.getBoundingClientRect().top+s, lines={};
  for(let [x,y,a] of c.rows.values())(lines[Math.round(y+top)]??=[]).push([x,a]);
  for(let y in lines)out.push([+y,lines[y].sort((a,b)=>a[0]-b[0]).map(v=>v[1]).join('').trim()])}
  for(let img of document.querySelectorAll('.image-wrapper img'))out.push([Math.round(img.getBoundingClientRect().top+s),img.dataset.lazySrc||img.src]);
  return [s,el.scrollHeight-el.clientHeight,out]}""")
  for y,t in items:
   if t and not t.startswith('data:'):rows[y]=t
  if pos>=end-1:break
  page.evaluate("s=>document.querySelector('[class*=hide-origin-scrollbar]').scrollTop=s",pos+1450)
 else:raise RuntimeError("Scroll failed")
 Path("rows.json").write_text(json.dumps(sorted(rows.items()),ensure_ascii=False),encoding="utf8")
 print(len(photos),sum(x in photos for x in rows.values()))
 print(pos,end,len(rows),sum('昵称' in x for x in rows.values()))
from catalog import parse,write
import hashlib
lines=[]
for y,t in sorted(rows.items()):
 if t.startswith('https://'):
  if not lines:continue
  if t not in photos:raise RuntimeError('Missing photo, retaining last release')
  file='img/'+hashlib.sha256(photos[t]).hexdigest()[:24]+'.webp'
  Path('docs',file).write_bytes(photos[t])
  lines.append('@'+file)
 elif t.startswith(('昵称','车型','车车型')):lines.append(t)
 elif lines:raise RuntimeError('Unexpected layout')
cars=parse(lines)
if len(cars)<807 or sum(x.startswith('昵称') for x in lines)<715 or sum(not x[7] for x in cars)>1 or sum(len(x[7]) for x in cars)<len(cars):
 raise RuntimeError('Incomplete import, retaining last release')
write(cars,'docs')
keep={f for c in cars for f in c[7]}
for f in Path('docs/img').glob('*.webp'):
 if f.name!='0.webp' and f.as_posix()[5:] not in keep:f.unlink()
