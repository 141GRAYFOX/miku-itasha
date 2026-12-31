"""Generate the public Gallery media manifest without copying or transforming files."""
from pathlib import Path
import argparse
import hashlib
import json
import re
from PIL import Image

PHOTO = re.compile(r"img/[a-f0-9]{1,64}\.webp\Z")
LIMITS = {"img": (350000, 960), "hd": (3000000, 2560)}

def parse_catalog(raw):
    text = raw.decode("utf-8")
    prefix, marker, date = text.rpartition(",date=")
    if not marker or "=" not in prefix:
        raise ValueError("Unexpected catalog data.js format")
    rows = json.loads(prefix.split("=",1)[1])
    when = json.loads(date)
    if not isinstance(rows,list) or not rows or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",when):
        raise ValueError("Invalid catalog")
    return rows, when

def generate(site):
    site=Path(site)
    raw=(site/"data.js").read_bytes()
    rows, _ = parse_catalog(raw)
    keys=set()
    for row in rows:
        if not isinstance(row,list) or len(row)<8 or not isinstance(row[7],list):
            raise ValueError("Invalid catalog row")
        for src in set(row[7])|{row[4]}:
            if src=="missing.svg":
                continue
            if not isinstance(src,str) or not PHOTO.fullmatch(src):
                raise ValueError(f"Unexpected public path: {src!r}")
            keys.add(src)
            hd="hd/"+src[4:]
            if (site/hd).is_file():
                keys.add(hd)
    files={}
    for path in sorted(keys):
        file=site/path
        if not file.is_file():
            raise ValueError(f"Missing public image: {path}")
        data=file.read_bytes()
        max_bytes, max_edge=LIMITS[path.split("/",1)[0]]
        if len(data)<13 or len(data)>max_bytes or data[:4]!=b"RIFF" or data[8:12]!=b"WEBP":
            raise ValueError(f"Invalid public image: {path}")
        with Image.open(file) as image:
            w,h=image.size
            if image.format!="WEBP" or min(w,h)<1 or max(w,h)>max_edge:
                raise ValueError(f"Public image dimensions out of bounds: {path}")
        files[path]={"sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data),"width":w,"height":h}
    result={"schema":1,"catalogSha256":hashlib.sha256(raw).hexdigest(),"files":files}
    out=site/"media-manifest.json"
    temporary=out.with_suffix(".tmp")
    temporary.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"),sort_keys=True),encoding="utf-8")
    temporary.replace(out)
    print(f"Public media manifest: {len(rows)} rows, {len(files)} images, {out.stat().st_size} bytes")
    return result

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--site",default="docs")
    generate(parser.parse_args().site)

