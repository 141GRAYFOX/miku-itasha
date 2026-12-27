import json,re,hashlib,datetime
from pathlib import Path
def parse(a):
 cars=[]
 for x in a:
  if x.startswith('@'):
   if cars:cars[-1][-1].append(x[1:])
  elif x.startswith('昵称'):
   name,area=re.fullmatch(r'昵称[：:]\s*(.+?)\s*(?:活动|主动)?地区[：:]\s*(.+)',x).groups()
   city,*n=re.split('注[：:]',area,1)
  else:
   model,theme=re.fullmatch(r'车?车型[：:]\s*(.+?)\s*(?:主题|出题|题材|车型)[：:]?\s*(.+)',x).groups()
   theme,*note=re.split('注[：:]',theme,1)
   fields=[v.strip() for v in [name,city,model,theme]]
   key=hashlib.sha256('|'.join(fields).encode()).hexdigest()[:14]
   while any(c[5]==key for c in cars):key+='x'
   cars.append(fields+['',key,' · '.join(n+note),[]])
 for c in cars:c[4]=next(iter(c[-1]),'missing.svg')
 return cars
def write(cars,d):
 stamp=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d')
 Path(d,'data.js').write_text('const cars='+json.dumps(cars,ensure_ascii=False)+',date='+json.dumps(stamp),encoding='utf8')
if __name__=='__main__':
 a=json.load(open('lines.json'))
 it=iter(range(808))
 cars=parse(['@img/%d.webp'%next(it) if x.startswith('@') else x for x in a[1:]])
 print(len(cars),len(set(c[5] for c in cars)),sum(len(c[-1]) for c in cars))
 write(cars,'repo/docs')
