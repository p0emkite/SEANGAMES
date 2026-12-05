import {replaceLockerPrize} from "./locker-prizes.js";
export function installLockerAdmin(scene,cells){
 const $=id=>document.getElementById(id),grid=$("locker-admin-grid"),file=$("locker-admin-file"),label=$("locker-admin-current"),status=$("locker-admin-status"),choose=$("locker-admin-choose");
 let selected=null,busy=false;
 function render(number){
  if(busy)return;
  selected=cells.find(c=>c.number===number)||selected||cells[0];
  grid.replaceChildren();
  for(const c of [...cells].sort((a,b)=>a.number-b.number)){const b=document.createElement("button");b.type="button";b.textContent=String(c.number).padStart(2,"0");b.setAttribute("aria-pressed",String(c===selected));b.disabled=c.open||c.taken;b.onclick=()=>render(c.number);grid.append(b)}
  label.textContent=String(selected.number).padStart(2,"0")+"번 · "+selected.rewardName;
  choose.disabled=selected.open||selected.taken;status.textContent=choose.disabled?"이미 열린 사물함입니다.":"";
 }
 choose.onclick=()=>{if(!busy&&!choose.disabled){file.value="";file.click()}};
 file.onchange=async()=>{const model=file.files?.[0],cell=selected;if(!model||busy)return;busy=true;choose.disabled=true;$("operator-close").disabled=true;for(const b of grid.children)b.disabled=true;status.textContent="GLB 불러오는 중…";let message;
  try{const name=await replaceLockerPrize(scene,cell,model);message=String(cell.number).padStart(2,"0")+"번 적용 및 저장 완료 · "+name}catch(e){message="변경 실패: "+(e.message||e);console.warn(e)}finally{busy=false;$("operator-close").disabled=false;render(cell.number);status.textContent=message;file.value=""}
 };
 return {show:render,busy:()=>busy};
}
