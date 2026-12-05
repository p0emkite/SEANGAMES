import {fields,normalizeSettings} from "./machine-settings.js";
export function installOperatorPanel(game,{canOpen,onOpen,onClose}){
 const panel=document.getElementById("operator-panel"),select=document.getElementById("operator-machine"),list=document.getElementById("operator-fields"),status=document.getElementById("operator-status");
 let values={},open=false;const enabled=import.meta.env.DEV||new URLSearchParams(location.search).get("admin")==="1";
 function display(config){values=normalizeSettings(config);list.replaceChildren();for(const [key,name,min,max,step,def,unit] of fields){const label=document.createElement("label"),title=document.createElement("span"),out=document.createElement("output"),range=document.createElement("input");title.textContent=name;range.type="range";range.min=min;range.max=max;range.step=step;range.value=values[key];out.textContent=values[key]+" "+unit;range.oninput=()=>{values[key]=Number(range.value);out.textContent=range.value+" "+unit;status.textContent="변경됨 · 적용 버튼을 눌러 저장"};label.append(title,out,range);list.append(label)}}
 function selectCurrent(){display(game.operatorMachines().find(m=>m.id===Number(select.value))?.config);status.textContent=""}
 function close(){if(!open)return;open=false;panel.hidden=true;onClose()}
 function show(){if(!enabled||!canOpen())return false;open=true;panel.hidden=false;select.replaceChildren();for(const m of game.operatorMachines()){const o=document.createElement("option");o.value=m.id;o.textContent=m.name;select.append(o)}selectCurrent();onOpen();return true}
 select.onchange=selectCurrent;document.getElementById("operator-reset").onclick=()=>{display(normalizeSettings());status.textContent="기본값 복원 · 적용 버튼을 눌러 저장"};
 document.getElementById("operator-save").onclick=()=>{status.textContent=game.configure(Number(select.value),values)?"현재 기기에 적용됨":"설정 적용 또는 브라우저 저장에 실패했습니다."};
 document.getElementById("operator-all").onclick=()=>{status.textContent=game.operatorMachines().map(m=>game.configure(m.id,values)).every(Boolean)?"두 기기에 적용됨":"일부 기기의 설정 적용 또는 저장에 실패했습니다."};
 document.getElementById("operator-close").onclick=close;
 panel.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();close()}});
 if(enabled){document.getElementById("operator-launch").hidden=false;document.getElementById("operator-launch").onclick=()=>open?close():show()}
 return {toggle(){if(open){close();return true}return show()}};
}
