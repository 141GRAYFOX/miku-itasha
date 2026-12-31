"""Build bounded public history only from verified catalog artifacts."""
import argparse, hashlib, json, os, re
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from build_media_manifest import parse_catalog
from verify_no_regression import check
BASE="https://141grayfox.github.io/miku-itasha/"
LIMIT=30
DETAILS=30
MAX=500000
ID=re.compile(r"[a-f0-9]{14}\Z")
FIELDS={0:"display",1:"region",2:"model",3:"theme",4:"photo",6:"tag",7:"photo"}
EVENTS={"push","workflow_dispatch","schedule"}
ACTIONS=("added","modified","removed")
def sha(raw):
    return hashlib.sha256(raw).hexdigest()
def fetch(name,bound,optional=False):
    req=Request(BASE+name+"?verify="+str(int(datetime.now().timestamp())),headers={"Cache-Control":"no-cache","User-Agent":"itasha-pages-sync-log"})
    try:
        with urlopen(req,timeout=30) as r:
            raw=r.read(bound+1)
    except HTTPError as ex:
        if optional and ex.code==404:
            return None
        raise
    if len(raw)>bound:
        raise ValueError("Public artifact too large")
    return raw
def sanitize(e):
    # Reconstruct from an allowlist; never retain prior unknown/private values.
    out={k:e[k] for k in ("catalogSha256","catalogDate","builtAt","run","event")}
    if not re.fullmatch(r"[a-f0-9]{64}",out["catalogSha256"]) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",out["catalogDate"]):
        raise ValueError("Invalid catalog identity")
    if not re.fullmatch(r"\d{1,20}",out["run"]) or out["event"] not in EVENTS or datetime.fromisoformat(out["builtAt"]).utcoffset()!=timedelta(hours=8):
        raise ValueError("Invalid build identity")
    for k in ("total","added","modified","removed","standard","hd"):
        v=e[k]
        if type(v)!=int or not 0<=v<=1000000:
            raise ValueError("Invalid count")
        out[k]=v
    out["details"]={}
    for k in ACTIONS:
        items=e["details"][k]
        if not isinstance(items,list) or len(items)>min(DETAILS,out[k]):
            raise ValueError("Invalid detail list")
        out["details"][k]=[]
        for item in items:
            if not ID.fullmatch(item["id"]):
                raise ValueError("Invalid public ID")
            entry={"id":item["id"]}
            if k=="modified":
                fields=item["fields"]
                if not isinstance(fields,list) or not fields or not set(fields)<=set(FIELDS.values()):
                    raise ValueError("Invalid public field category")
                entry["fields"]=sorted(set(fields))
            out["details"][k].append(entry)
    return out
def make_log(candidate,live,manifest,prior,run,event,stamp):
    check(candidate,live)
    if manifest.get("schema")!=1 or manifest.get("catalogSha256")!=sha(candidate):
        raise ValueError("Manifest mismatch")
    old={r[5]:r for r in parse_catalog(live)[0]}
    rows,date=parse_catalog(candidate)
    new={r[5]:r for r in rows}
    added=sorted(new.keys()-old.keys())
    removed=sorted(old.keys()-new.keys())
    modified=[]
    for key in sorted(new.keys()&old.keys()):
        fields=sorted({label for i,label in FIELDS.items() if new[key][i]!=old[key][i]})
        if fields:
            modified.append({"id":key,"fields":fields})
    entry=sanitize(dict(catalogSha256=sha(candidate),catalogDate=date,builtAt=stamp,run=run,event=event,total=len(new),added=len(added),modified=len(modified),removed=len(removed),standard=sum(k.startswith("img/") for k in manifest["files"]),hd=sum(k.startswith("hd/") for k in manifest["files"]),details={"added":[{"id":x} for x in added[:DETAILS]],"modified":modified[:DETAILS],"removed":[{"id":x} for x in removed[:DETAILS]]}))
    history=[]
    if prior is not None:
        if prior.get("schema")!=1 or not isinstance(prior.get("entries"),list) or not 1<=len(prior["entries"])<=LIMIT:
            raise ValueError("Invalid published history")
        history=[sanitize(e) for e in prior["entries"]]
        if history[0]["catalogSha256"]!=sha(live):
            raise ValueError("Published history/catalog mismatch; retry after propagation")
    if history and history[0]["run"]==run and history[0]["catalogSha256"]==sha(candidate):
        return {"schema":1,"entries":history}
    return {"schema":1,"entries":[entry,*history[:LIMIT-1]]}
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--site",default="docs")
    ap.add_argument("--live-fixture")
    ap.add_argument("--history-fixture")
    args=ap.parse_args()
    site=Path(args.site)
    candidate=(site/"data.js").read_bytes()
    live=Path(args.live_fixture).read_bytes() if args.live_fixture else fetch("data.js",2000000)
    prior=Path(args.history_fixture).read_bytes() if args.history_fixture else (None if args.live_fixture else fetch("sync-log.json",MAX,True))
    result=make_log(candidate,live,json.loads((site/"media-manifest.json").read_text(encoding="utf-8")),json.loads(prior) if prior is not None else None,os.environ.get("GITHUB_RUN_ID","0"),os.environ.get("GITHUB_EVENT_NAME","workflow_dispatch"),datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds"))
    raw=json.dumps(result,separators=(",",":"),sort_keys=True).encode()
    if len(raw)>MAX:
        raise ValueError("History too large")
    target=site/"sync-log.json"
    temp=target.with_suffix(".tmp")
    temp.write_bytes(raw)
    temp.replace(target)
    print("Public log:",len(result["entries"]),"entries;",len(raw),"bytes")
if __name__=="__main__":
    main()
