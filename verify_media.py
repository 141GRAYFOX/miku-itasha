"""Validate the Pages deployment before replacing the live site."""
from pathlib import Path
import json
site=Path('docs')
cars=json.loads((site/'data.js').read_text(encoding='utf8').split('=',1)[1].rsplit(',date=',1)[0])
count=0
for c in cars:
 for src in c[7]:
  if not src.startswith('img/') or Path(src).name!=src[4:]:
   raise ValueError('Unexpected photo path')
  for folder in ['img','hd']:
   if (site/folder/Path(src).name).stat().st_size==0:
    raise ValueError('Empty photo')
  count+=1
size=sum(p.stat().st_size for p in site.rglob('*') if p.is_file())
print(len(cars),'records,',count,'photo pairs,',size,'bytes')
if size>=950_000_000:raise RuntimeError('Site approaching the Pages size limit')
