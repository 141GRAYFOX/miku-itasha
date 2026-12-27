from PIL import Image,ImageOps
from pathlib import Path
import io
def encode(raw,edge,quality):
 with Image.open(io.BytesIO(raw)) as im:
  im.draft('RGB',(edge,edge))
  im.thumbnail((edge,edge),Image.Resampling.LANCZOS)
  final=ImageOps.exif_transpose(im).convert('RGB')
  buf=io.BytesIO()
  final.save(buf,'WEBP',quality=quality,method=3)
  return buf.getvalue()
def variants(raw):
 return encode(raw,960,82),encode(raw,2560,92)
