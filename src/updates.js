import {validRelease,shouldOffer,updateURL} from "./update-policy.js";
export function createUpdateMonitor(current,{enabled=true,interval=15000}={}){
 const panel=document.getElementById("update-notice"),detail=document.getElementById("update-versions"),button=document.getElementById("apply-update"),hint=document.getElementById("update-pointer-hint");
 let remote=null,safe=true,inFlight=false,lastCheck=0,applying=false;
 function render(){
  const visible=enabled&&!applying&&shouldOffer(current,remote,safe);
  panel.hidden=!visible;
  if(visible){detail.textContent=current.version===remote.version?"v"+current.version+" · 새 빌드":"v"+current.version+" → v"+remote.version;hint.hidden=!document.pointerLockElement;}
 }
 function setSafe(value){const returned=!safe&&!!value;safe=!!value;render();if(returned)check(true)}
 async function check(force=false){
  if(!enabled||document.hidden||inFlight||(!force&&Date.now()-lastCheck<3000))return;
  inFlight=true;lastCheck=Date.now();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
  try{
   const url=new URL(import.meta.env.BASE_URL+"version.json",location.origin);url.searchParams.set("_",String(Date.now()));
   const response=await fetch(url,{cache:"no-store",credentials:"same-origin",signal:controller.signal});
   if(!response.ok)return;
   const data=await response.json();if(validRelease(data)){remote=data;render()}
  }catch{}finally{clearTimeout(timer);inFlight=false}
 }
 button.onclick=()=>{
  if(applying||!shouldOffer(current,remote,safe))return;
  applying=true;button.disabled=true;render();
  if(document.pointerLockElement)document.exitPointerLock();
  location.replace(updateURL(location.href,remote));
 };
 if(enabled){
  check(true);setInterval(check,interval);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)check(true)});
  window.addEventListener("focus",()=>check());
  window.addEventListener("online",()=>check(true));
  document.addEventListener("pointerlockchange",render);
 }
 return {setSafe,check};
}
