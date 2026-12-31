"""Fail closed if an automated Pages deployment would regress the live catalog."""
from pathlib import Path
import argparse
import hashlib
import json
from urllib.request import Request, urlopen
from build_media_manifest import parse_catalog

LIVE_URL="https://141grayfox.github.io/miku-itasha/data.js"

def ids(rows):
    keys=[r[5] for r in rows]
    if len(keys)!=len(set(keys)) or any(not isinstance(x,str) or not x for x in keys):
        raise ValueError("Duplicate/invalid public catalog identifiers")
    return set(keys)

def check(candidate,live):
    new,n_date=parse_catalog(candidate)
    old,o_date=parse_catalog(live)
    new_ids,old_ids=ids(new),ids(old)
    if len(new)<len(old) or n_date<o_date:
        raise RuntimeError(f"Refuse regression: candidate {len(new)} / {n_date}, live {len(old)} / {o_date}")
    # The auto-publisher must not accidentally lose material previously published.
    missing=old_ids-new_ids
    if missing:
        raise RuntimeError(f"Refuse regression: {len(missing)} existing public IDs absent; manual review required")
    print(f"No regression: {len(old)} live -> {len(new)} candidate; {o_date} -> {n_date}")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--site",default="docs")
    parser.add_argument("--live-fixture",help="Local QA fixture, production always reads the real live Pages data")
    args=parser.parse_args()
    site=Path(args.site)
    candidate=(site/"data.js").read_bytes()
    manifest=json.loads((site/"media-manifest.json").read_text(encoding="utf-8"))
    if manifest.get("schema")!=1 or manifest.get("catalogSha256")!=hashlib.sha256(candidate).hexdigest():
        raise RuntimeError("Public manifest does not match candidate data.js")
    if args.live_fixture:
        live=Path(args.live_fixture).read_bytes()
    else:
        request=Request(LIVE_URL,headers={"Cache-Control":"no-cache","User-Agent":"itasha-pages-verifier"})
        with urlopen(request,timeout=30) as response:
            live=response.read(2_000_001)
        if len(live)>2_000_000:
            raise RuntimeError("Live catalog exceeds safety bound")
    check(candidate,live)

