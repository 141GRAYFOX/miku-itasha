/* Public media only. Cache the exact bytes, keyed by published SHA-256. */
(() => {
  const MiB=1024*1024, LIMIT=180*MiB, MEMORY_LIMIT=24*MiB, NAME='itasha-public-photos-v3';
  const BASE=new URL('.',document.baseURI), persistent=location.protocol!=='file:'&&'caches'in window;
  const INDEX='itasha-public-photos-index-v3', bindings=new WeakMap(), visible=new Map(), inflight=new Map(), memory=new Map();
  let storePromise, writes=Promise.resolve(), memoryBytes=0, observer, generation=0;
  let manifest={};
  const manifestReady=persistent?fetch(new URL("media-manifest.json",BASE),{credentials:"same-origin",cache:"no-cache"}).then(r=>r.ok?r.json():null).then(m=>{if(m?.schema===1&&/^[a-f0-9]{64}$/.test(m.catalogSha256||"")&&m.files&&typeof m.files==="object"&&Object.keys(m.files).length<=6000)manifest=m.files}).catch(()=>{}):Promise.resolve();
  const now=()=>Date.now();
  function parts(src){
    if(typeof src!=='string')return null;
    const m=src.match(/^(img|hd)\/([a-f0-9]{1,64}\.webp)$/i);
    if(!m||m[2].toLowerCase()!==m[2])return null;
    return {name:m[2],small:'img/'+m[2],large:'hd/'+m[2]};
  }
  function descriptor(src,kind){
    const p=parts(src);if(!p)return null;
    const path=kind==='full'?p.large:p.small;
    const m=manifest[path], published=m?.sha256, hash=/^[a-f0-9]{64}$/.test(published||'')?published:'';
    const url=new URL(path,BASE);
    if(!persistent)return {path,key:url.href,hash:'',kind};
    // Date is only a fallback if the generated content manifest is unavailable.
    const fallback=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?date:'unknown';
    url.searchParams.set('photo',hash||fallback);
    return {path,key:url.href,hash,bytes:Number.isInteger(m?.bytes)?m.bytes:0,kind};
  }
  function isOurKey(key){try{
    const u=new URL(key),rel=u.pathname.slice(BASE.pathname.length);
    return u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)&&!!parts(rel)&&/^(?:[a-f0-9]{64}|\d{4}-\d{2}-\d{2}|unknown)$/.test(u.searchParams.get('photo')||'');
  }catch{return false}}
  function index(){try{const v=JSON.parse(localStorage.getItem(INDEX)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {}}}
  function saveIndex(v){try{localStorage.setItem(INDEX,JSON.stringify(v));}catch{}}
  function store(){if(!persistent)return Promise.resolve(null);return storePromise??=(caches.open(NAME).catch(()=>null))}
  function touch(key,bytes){const v=index();v[key]={bytes,at:now()};saveIndex(v)}
  function memorize(key,blob){
    if(memory.has(key)){memoryBytes-=memory.get(key).size;memory.delete(key)}
    memory.set(key,blob);memoryBytes+=blob.size;
    while(memoryBytes>MEMORY_LIMIT&&memory.size>1){const first=memory.keys().next().value;if(first===key)break;memoryBytes-=memory.get(first).size;memory.delete(first)}
  }
  function memGet(key){const b=memory.get(key);if(b){memory.delete(key);memory.set(key,b)}return b}
  async function budget(){try{
    const e=await navigator.storage?.estimate?.();
    return e?.quota?Math.max(12*MiB,Math.min(LIMIT,Math.floor(e.quota*.25))):LIMIT;
  }catch{return LIMIT}}
  async function actualIndex(c){
    const v=index(),clean={};
    for(const req of await c.keys()){
      if(!isOurKey(req.url))continue;
      const prior=v[req.url];
      if(prior&&Number.isFinite(prior.bytes)&&prior.bytes>0){clean[req.url]=prior;continue}
      const res=await c.match(req);
      const length=Number(res?.headers.get('content-length'));
      if(length>0)clean[req.url]={bytes:length,at:0};
      else if(res)clean[req.url]={bytes:(await res.blob()).size,at:0};
    }
    return clean;
  }
  function serialWrite(fn){const run=async()=>navigator.locks?.request?navigator.locks.request(NAME,fn):fn();const out=writes.then(run,run);writes=out.catch(()=>{});return out}
  async function persist(desc,blob){
    const c=await store();if(!c){memorize(desc.key,blob);return}
    await serialWrite(async()=>{
      let idx=await actualIndex(c),size=Object.values(idx).reduce((n,v)=>n+v.bytes,0),max=await budget();
      if(idx[desc.key])size-=idx[desc.key].bytes;
      for(const [key,v] of Object.entries(idx).sort((a,b)=>a[1].at-b[1].at)){
        if(size+blob.size<=max)break;if(key===desc.key)continue;
        await c.delete(key);size-=v.bytes;delete idx[key];
      }
      try{await c.put(desc.key,new Response(blob,{headers:{'content-type':'image/webp','content-length':String(blob.size)}}));idx[desc.key]={bytes:blob.size,at:now()};saveIndex(idx)}
      catch{memorize(desc.key,blob);saveIndex(idx)}
    })
  }
  async function cached(desc){
    if(!desc)return null;
    const b=memGet(desc.key);if(b)return {blob:b,kind:desc.kind,path:desc.path,cached:true};
    const c=await store();
    if(c)try{
      const r=await c.match(desc.key);if(r){const blob=await r.blob();touch(desc.key,blob.size);return {blob,kind:desc.kind,path:desc.path,cached:true}}
    }catch{}
    return null;
  }
  async function verified(desc,blob){
    const raw=await blob.arrayBuffer(),b=new Uint8Array(raw);
    if(b.length<13||String.fromCharCode(...b.slice(0,4))!=='RIFF'||String.fromCharCode(...b.slice(8,12))!=='WEBP')throw Error('照片格式无效');
    if(desc.bytes&&blob.size!==desc.bytes)throw Error('照片大小不符');
    if(desc.hash&&crypto.subtle){const a=await crypto.subtle.digest('SHA-256',raw);const hex=Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');if(hex!==desc.hash)throw Error('照片已更新，请刷新页面')}
  }
  async function fetchImage(desc){
    const existing=await cached(desc);if(existing)return existing;
    if(inflight.has(desc.key))return inflight.get(desc.key);
    const started=generation;
    const promise=(async()=>{
      const r=await fetch(desc.key,{credentials:'same-origin',cache:'default'});if(!r.ok)throw Error('照片暂不可用');
      const blob=await r.blob();if(blob.size>8*MiB)throw Error('照片超出安全尺寸');await verified(desc,blob);
      if(started===generation){try{await persist(desc,blob)}catch{memorize(desc.key,blob)}}
      const item={blob,kind:desc.kind,path:desc.path,cached:false};if(desc.kind==='full')upgradeVisible(desc.path,item);
      return item;
    })().finally(()=>inflight.delete(desc.key));inflight.set(desc.key,promise);return promise;
  }
  async function get(src,{prefer='standard',forceFull=false}={}){
    await manifestReady;
    const full=descriptor(src,'full'),small=descriptor(src,'standard');if(!full||!small)throw Error('无效照片');
    const hd=await cached(full);if(hd)return hd;
    if(forceFull)return fetchImage(full);
    const std=await cached(small);if(std)return std;
    return fetchImage(prefer==='full'?full:small);
  }
  function release(img,clear=false){const b=bindings.get(img);if(b){URL.revokeObjectURL(b.url);bindings.delete(img)}if(clear)img.removeAttribute('src')}
  function assign(img,item){
    const previous=bindings.get(img);
    if(previous?.kind==='full'&&item.kind==='standard'&&parts(previous.path)?.name===parts(item.path)?.name)return;
    const url=URL.createObjectURL(item.blob);
    img.src=url;bindings.set(img,{url,blob:item.blob,kind:item.kind,path:item.path});
    if(previous)URL.revokeObjectURL(previous.url);
  }
  function copy(target,source){const b=bindings.get(source);if(b)assign(target,b);else{release(target);target.src=source.src}}
  async function direct(src){const img=new Image();img.src=src;await img.decode();return img}
  async function decodeFile(file){const url=URL.createObjectURL(file);try{return await direct(url)}finally{URL.revokeObjectURL(url)}}
  async function decode(src,opts={}){
    if(!persistent)return direct(opts.forceFull||opts.prefer==='full'?parts(src)?.large||src:parts(src)?.small||src);
    const item=await get(src,opts);return decodeFile(item.blob);
  }
  async function display(img,src,{prefer='standard',progressive=false,valid=()=>true,onQuality=()=>{},onError=()=>{}}={}){
    const p=parts(src);if(!p||!persistent){if(valid()){release(img);img.src=src;if(prefer==='full'&&p){const full=new Image();full.onload=()=>{if(valid()){img.src=full.src;onQuality('full')}};full.onerror=()=>valid()&&onError(true);full.src=p.large}}return}
    let shown=false;
    try{
      const first=await get(src,{prefer:progressive?'standard':prefer});
      if(valid()){assign(img,first);shown=true;onQuality(first.kind)}
      if(progressive&&first.kind!=='full'&&valid()){
        const full=await get(src,{forceFull:true});if(valid()){assign(img,full);onQuality('full')}
      }
    }catch(e){if(valid()){if(!shown)img.src='missing.svg';onError(shown)}}
  }
  function upgradeVisible(path,item){
    const p=parts(path);if(!p)return;
    for(const [img,entry] of visible)if(parts(entry.src)?.name===p.name&&img.isConnected&&bindings.get(img)?.kind!=='full')assign(img,item);
  }
  function watch(img,src){
    if(!parts(src)||!persistent||!('IntersectionObserver'in window)){img.src=src;return}
    img.dataset.cachePhoto=src;
    observer??=new IntersectionObserver(entries=>{
      for(const e of entries){
        const target=e.target,src=target.dataset.cachePhoto;
        if(e.isIntersecting&&target.isConnected){const token={src};visible.set(target,token);display(target,src,{valid:()=>visible.get(target)===token&&target.isConnected})}
        else{visible.delete(target);release(target,true)}
      }
    },{rootMargin:'280px 0px'});
    observer.observe(img);
  }
  function unwatch(img){observer?.unobserve(img);visible.delete(img);release(img,true)}
  async function usage(){const c=await store();let keys=0,bytes=0,high=0;
    if(c)await serialWrite(async()=>{const v=await actualIndex(c);saveIndex(v);keys=Object.keys(v).length;bytes=Object.values(v).reduce((n,x)=>n+x.bytes,0);high=Object.keys(v).filter(k=>new URL(k).pathname.includes('/hd/')).length});
    return {keys,bytes,high,limit:await budget(),persistent:!!c,memoryBytes};
  }
  async function clear(){generation++;await serialWrite(async()=>{const c=await store();if(c)for(const req of await c.keys())if(isOurKey(req.url))await c.delete(req);saveIndex({});memory.clear();memoryBytes=0})}
  window.GalleryMedia={watch,unwatch,display,decode,decodeFile,copy,release,usage,clear};
})();
