import json,re,hashlib,datetime
from pathlib import Path
# Confirmed assignments for vehicle notes written on a shared nickname line.
assignments={('无笙','广东深圳','已卖车'): '小米SU7'}

def apply_group_note(group,notes):
 if not group or not notes:return
 note=notes[0].strip()
 if not note:return
 owner,city=group[0][:2]
 target=assignments.get((owner,city,note))
 if note=='已退群' or note.startswith('已退群 '):
  matches=group
 elif target:
  matches=[c for c in group if c[2].casefold()==target.casefold()]
 elif len(group)==1:
  matches=group
 elif any(note in c[6] for c in group):
  return
 else:
  matches=[]
 if not matches or (target and len(matches)!=1):
  for c in group:c.append(note)
  return
 for c in matches:
  if note not in c[6]:c[6]=' · '.join(filter(None,[note,c[6]]))

def parse(a):
 cars=[];start=0;n=[]
 for x in a:
  if x.startswith('@'):
   if cars:cars[-1][7].append(x[1:])
  elif x.startswith('昵称'):
   apply_group_note(cars[start:],n)
   start=len(cars)
   name,area=re.fullmatch(r'昵称[：:]\s*(.+?)\s*(?:活动|主动)?地区[：:]\s*(.+)',x).groups()
   city,*n=re.split('注[：:]',area,1)
  else:
   model,theme=re.fullmatch(r'车?车型[：:]\s*(.+?)\s*(?:主题|出题|题材|车型)[：:]?\s*(.+)',x).groups()
   theme,*note=re.split('注[：:]',theme,1)
   fields=[v.strip() for v in [name,city,model,theme]]
   key=hashlib.sha256('|'.join(fields).encode()).hexdigest()[:14]
   while any(c[5]==key for c in cars):key+='x'
   cars.append(fields+['',key,' · '.join(note),[]])
 apply_group_note(cars[start:],n)
 for c in cars:c[4]=next(iter(c[7]),'missing.svg')
 return cars
def write(cars,d):
 stamp=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d')
 Path(d,'data.js').write_text('const cars='+json.dumps(cars,ensure_ascii=False)+',date='+json.dumps(stamp),encoding='utf8')
if __name__=='__main__':
 a=json.load(open('lines.json'))
 it=iter(range(808))
 cars=parse(['@img/%d.webp'%next(it) if x.startswith('@') else x for x in a[1:]])
 print(len(cars),len(set(c[5] for c in cars)),sum(len(c[7]) for c in cars))
 write(cars,'repo/docs')
