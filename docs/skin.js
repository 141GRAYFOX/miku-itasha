const themePreference=matchMedia('(prefers-color-scheme:dark)')
function pref(k,fallback=''){
 try{return localStorage.getItem('itasha-'+k)||fallback}catch{return fallback}
}
function storePref(k,v){try{localStorage.setItem('itasha-'+k,v)}catch{}}
let appearance=pref('skin','auto')
function applySkin(){
 const dark=appearance==='dark'||appearance==='auto'&&themePreference.matches
 document.documentElement.dataset.skin=dark?'dark':'light'
 const btn=document.querySelector('#skin')
 if(btn){
  const next=appearance==='auto'?(themePreference.matches?'浅色':'深色'):appearance==='dark'?(themePreference.matches?'跟随系统':'浅色'):(themePreference.matches?'深色':'跟随系统')
  btn.title='当前'+({auto:'跟随系统',dark:'深色',light:'浅色'}[appearance])+' · 切换到'+next
  btn.setAttribute('aria-label',btn.title)
  btn.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">'+
   ({auto:'<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/>',dark:'<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',light:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'})[appearance]+'</svg>'
 }
}
applySkin()
themePreference.addEventListener('change',applySkin)
addEventListener('pageshow',()=>{appearance=pref('skin','auto');applySkin()})
addEventListener('DOMContentLoaded',()=>{
 const btn=document.querySelector('#skin')
 if(!btn)return
 applySkin()
 btn.onclick=()=>{
  appearance=appearance==='auto'?(themePreference.matches?'light':'dark'):appearance==='dark'?(themePreference.matches?'auto':'light'):(themePreference.matches?'dark':'auto')
  storePref('skin',appearance);applySkin()
  const label=document.querySelector('#skinLabel')
  label.textContent={auto:'跟随系统',dark:'深色模式',light:'浅色模式'}[appearance]
  clearTimeout(btn.timer);btn.timer=setTimeout(()=>label.textContent='',1600)
 }
})
