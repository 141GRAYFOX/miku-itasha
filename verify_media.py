"""Validate the Pages deployment before replacing the live site."""
from pathlib import Path
import json
site=Path('docs')
cars=json.loads((site/'data.js').read_text(encoding='utf8').split('=',1)[1].rsplit(',date=',1)[0])
count=0
sizes={}
# Generated thumbnails are lossy WebP (VP8) or extended WebP (VP8X).
def image_size(src):
 with (site/src).open('rb') as f:header=f.read(30)
 if header[12:16]==b'VP8 ':
  return [int.from_bytes(header[i:i+2],'little')&16383 for i in (26,28)]
 if header[12:16]==b'VP8X':
  return [int.from_bytes(header[i:i+3],'little')+1 for i in (24,27)]
 raise ValueError('Unknown preview format: '+src)

for c in cars:
 for src in c[7]:
  if not src.startswith('img/') or Path(src).name!=src[4:]:
   raise ValueError('Unexpected photo path')
  for folder in ['img','hd']:
   if (site/folder/Path(src).name).stat().st_size==0:
    raise ValueError('Empty photo')
  sizes[src]=image_size(src)
  count+=1
(site/'sizes.js').write_text('window.photoSizes='+json.dumps(sizes),encoding='utf8')
size=sum(p.stat().st_size for p in site.rglob('*') if p.is_file())
print(len(cars),'records,',count,'photo pairs,',size,'bytes')
if size>=950_000_000:raise RuntimeError('Site approaching the Pages size limit')
