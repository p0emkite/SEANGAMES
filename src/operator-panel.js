import {simpleSettings,gridCols,gridRows,chuteCells} from "./machine-settings.js";
export function installOperatorPanel(game,{canOpen,onOpen,onClose,lockerAdmin,getLockerTarget}){
 const $=id=>document.getElementById(id),panel=$("operator-panel"),select=$("operator-machine"),list=$("operator-fields"),status=$("operator-status");
 let values={},open=false;const enabled=true;
 const changed=()=>status.textContent="변경됨 · 적용 버튼을 눌러 저장";
 function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 function display(config){
  values=simpleSettings(config);list.replaceChildren();
  const section=element("section","operator-setting"),heading=element("h3","","놓는 범위");section.append(heading,element("p","","선택한 칸을 지나며 집게가 살짝 벌어집니다."),element("div","operator-grid-side","기계 뒤쪽"));
  const grid=element("div","operator-grid");grid.style.gridTemplateColumns="repeat("+gridCols+",1fr)";
  for(let i=0;i<gridCols*gridRows;i++){const chute=chuteCells.includes(i),btn=element("button",chute?"operator-chute":"operator-cell",chute?"출구":"");btn.type="button";btn.disabled=chute;btn.setAttribute("aria-label",chute?"경품 출구":(Math.floor(i/gridCols)+1)+"행 "+(i%gridCols+1)+"열 놓는 칸");const sync=()=>btn.setAttribute("aria-pressed",String(values.dropCells.includes(i)));sync();btn.onclick=()=>{values.dropCells=values.dropCells.includes(i)?values.dropCells.filter(n=>n!==i):[...values.dropCells,i];sync();changed()};grid.append(btn)}
  section.append(grid,element("div","operator-grid-side","플레이어 쪽"),element("p","operator-legend","분홍색: 힘을 푸는 칸 · 선택 없음: 출구까지 이동"));list.append(section);
  const force=element("section","operator-setting"),label=element("label","","집게 힘"),out=element("output","",values.gripStrength+"%"),range=element("input");range.type="range";range.min=0;range.max=100;range.step=1;range.value=values.gripStrength;range.setAttribute("aria-label","집게 힘");range.oninput=()=>{values.gripStrength=Number(range.value);out.textContent=range.value+"%";changed()};label.append(out,range);force.append(label,element("p","","100%: 놓는 범위 외에서 파지 유지 · 0%: 파지하지 않음"));list.append(force);
  const pity=element("section","operator-setting"),pl=element("label","","랜덤 횟수"),input=element("input","operator-number");input.type="number";input.min=0;input.max=100;input.step=1;input.value=values.pityEvery;input.setAttribute("aria-label","랜덤 횟수");input.oninput=()=>{values.pityEvery=Math.round(Math.max(0,Math.min(100,Number(input.value)||0)));changed()};pl.append(input);pity.append(pl,element("p","","N회마다 1개 이상 획득 보장 · 0회: 사용 안 함"));list.append(pity);
  const m=game.operatorMachines().find(m=>m.id===Number(select.value));if(m)pity.append(element("p","operator-legend","현재 기기 누적 플레이: "+m.attempts+"회"));
 }
 function selectCurrent(){display(game.operatorMachines().find(m=>m.id===Number(select.value))?.config);status.textContent=""}
 function close(){if(!open||lockerAdmin.busy())return;open=false;panel.hidden=true;onClose()}
 function show(){if(!enabled||!canOpen())return false;open=true;panel.hidden=false;select.replaceChildren();for(const m of game.operatorMachines()){const o=element("option","",m.name);o.value=m.id;select.append(o)}selectCurrent();const cell=getLockerTarget();setTab(cell?"locker":"machine",cell?.number);onOpen();return true}
 function setTab(tab,number){if(lockerAdmin.busy())return;const locker=tab==="locker";$("operator-machine-page").hidden=locker;$("operator-locker-page").hidden=!locker;$("operator-tab-machine").setAttribute("aria-pressed",String(!locker));$("operator-tab-locker").setAttribute("aria-pressed",String(locker));if(locker)lockerAdmin.show(number)}
 $("operator-tab-machine").onclick=()=>setTab("machine");$("operator-tab-locker").onclick=()=>setTab("locker");
 select.onchange=selectCurrent;$("operator-reset").onclick=()=>{display(simpleSettings());changed()};
 $("operator-save").onclick=()=>{status.textContent=game.configure(Number(select.value),simpleSettings(values))?"현재 기기에 적용됨":"설정 적용 또는 저장 실패"};
 $("operator-all").onclick=()=>{status.textContent=game.operatorMachines().map(m=>game.configure(m.id,simpleSettings(values))).every(Boolean)?"두 기기에 적용됨":"일부 기기의 설정 적용 또는 저장 실패"};
 $("operator-close").onclick=close;panel.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();close()}});
 if(enabled){$("operator-launch").hidden=false;$("operator-launch").onclick=()=>open?close():show()}
 return {toggle(){if(open){close();return true}return show()}};
}
