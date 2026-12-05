import {TransformNode,MeshBuilder,Vector3} from "@babylonjs/core";
import {newRound,start,advance,aim,chute} from "./key-logic.js";
const $=id=>document.getElementById(id);
const fmt=n=>String(n).padStart(2,"0");
export function createKeyGame(scene,f,machines,lockerCells){
 const inventory=new Set(),claimed=new Set(),games=new Map();
 const metal=f.material("metal","#c1c9d3"),white=f.material("ivory","#f7f0f4"),black=f.material("trim","#5e5067");
 const gold=f.material("key brass metal","#c5a65b"),yellow=f.material("cage","#f6cf45"),pink=f.material("cage pink","#f48bb5");
 const group=(name,parent)=>{const g=new TransformNode(name,scene);g.parent=parent;g.metadata={gameplay:true};return g};
 const box=(parent,name,w,h,d,x,y,z,m)=>f.box(parent,name,w,h,d,x,y,z,m);
 const cylinder=(parent,name,diameter,height,x,y,z,m)=>{const o=MeshBuilder.CreateCylinder(name,{diameter,height,tessellation:12},scene);o.parent=parent;o.position.set(x,y,z);o.material=m;return o};
 function rod(parent,name,a,b,thick,mat){
  const A=new Vector3(...a),B=new Vector3(...b),d=B.subtract(A),o=box(parent,name,thick,d.length(),thick,...A.add(B).scale(.5).asArray(),mat);
  o.rotationQuaternion=null;o.rotation.z=-Math.atan2(d.x,d.y);o.rotation.x=Math.atan2(d.z,Math.hypot(d.x,d.y));return o;
 }
 function build(cab,index){
  const s=newRound(Array.from({length:6},(_,i)=>index*6+i+1));
  const root=group("key gameplay",cab.root),cages=new Map();
  // Tray with an actual opening at the front-left; independent from the cabinet shell.
  box(root,"tray rear",.84,.045,.45,0,.69,.125,white);
  box(root,"tray front right",.60,.045,.21,.12,.69,-.205,white);
  box(root,"tray left rim",.055,.045,.21,-.3925,.69,-.205,white);
  box(root,"chute dark bottom",.18,.02,.20,chute.x,.46,chute.z,black);
  box(root,"chute wall rear",.19,.18,.018,chute.x,.57,-.105,black);
  for(const c of s.cages){
   const g=group("cage "+fmt(c.number),root),m=c.number%2?yellow:pink,half=.0525,t=.009;
   for(const a of [-1,1])for(const b of [-1,1]){
    box(g,"lattice",.105,t,t,0,a*half,b*half,m);box(g,"lattice",t,.105,t,a*half,0,b*half,m);box(g,"lattice",t,t,.105,a*half,b*half,0,m);
   }
   // Middle cross bars and a numbered eraser with a visible key inside.
   for(const a of [-1,1]){
    box(g,"lattice",.105,t,t,0,a*half,0,m);box(g,"lattice",t,.105,t,0,0,a*half,m);
   }
   box(g,"eraser",.065,.033,.055,0,-.021,0,white);
   const eraser=f.label(g,fmt(c.number),.05,.025,0,-.003,0,"#ffffff","#292929");eraser.rotation.x=Math.PI/2;
   box(g,"number plate",.068,.004,.038,0,.055,0,m);
   const tag=f.label(g,fmt(c.number),.061,.030,0,.059,0,c.number%2?"#f6cf45":"#f48bb5","#302d2b");tag.rotation.x=Math.PI/2;
   const ring=MeshBuilder.CreateTorus("key bow",{diameter:.024,thickness:.004,tessellation:10},scene);ring.parent=g;ring.position.set(-.018,.002,.011);ring.material=gold;
   box(g,"key blade",.035,.004,.009,.007,.002,.011,gold);box(g,"key tooth",.008,.004,.014,.019,.002,.016,gold);
   cages.set(c.number,g);
  }
  for(const x of [-.38,.38])box(root,"gantry fixed rail",.015,.018,.59,x,1.60,0,metal);
  const bridge=group("gantry bridge",root);box(bridge,"cross rail",.81,.022,.024,0,1.58,0,metal);
  const carriage=group("moving carriage",bridge);box(carriage,"carriage",.13,.068,.11,0,1.535,0,pink);
  const wire=box(carriage,"claw cable",.006,1,.006,0,1.48,0,black);
  const head=group("claw head",root);cylinder(head,"claw motor",.052,.065,0,.01,0,metal);cylinder(head,"claw collar",.073,.02,0,-.035,0,metal);
  const arms=[];
  for(let i=0;i<3;i++){
   const pivot=group("claw pivot "+i,head);pivot.rotation.y=i*Math.PI*2/3;
   const finger=group("claw finger",pivot);finger.position.x=.027;finger.position.y=-.035;
   rod(finger,"claw upper", [0,0,0],[.033,-.048,0],.012,metal);
   rod(finger,"claw lower",[.033,-.048,0],[.015,-.108,0],.010,metal);
   rod(finger,"claw tip",[.015,-.108,0],[-.010,-.118,0],.008,metal);arms.push(finger);
  }
  return {cab,s,cages,bridge,carriage,wire,head,arms};
 }
 machines.filter(m=>m.type==="key").forEach((cab,i)=>games.set(cab,build(cab,i)));
 function visual(g){
  const s=g.s;g.bridge.position.z=s.z;g.carriage.position.x=s.x;
  g.head.position.set(s.x,s.y,s.z);g.wire.scaling.y=Math.max(.02,1.50-s.y);g.wire.position.y=(1.50+s.y)/2;
  for(const arm of g.arms)arm.rotation.z=.40-s.grip*.80;
  for(const c of s.cages){const o=g.cages.get(c.number);o.setEnabled(c.active);o.position.set(c.x,c.y,c.z);o.rotation.y=c.angle}
 }
 for(const g of games.values())visual(g);
 let selected=null,lastNotice="",dirty=true;
 function updateLockerButtons(){
  const panel=$("locker-grid");panel.replaceChildren();
  for(const cell of (selected?.cells??[])){
   const button=document.createElement("button");button.type="button";button.textContent=fmt(cell.number)+(claimed.has(cell.number)?" ✓":"");button.disabled=!inventory.has(cell.number)||claimed.has(cell.number);
   button.setAttribute("aria-label",fmt(cell.number)+"번 로커");button.onclick=()=>claim(cell);panel.append(button);
  }
 }
 function claim(cell){
  if(!selected?.cells?.includes(cell)||!inventory.has(cell.number)||claimed.has(cell.number))return;
  inventory.delete(cell.number);claimed.add(cell.number);cell.open=true;cell.taken=false;cell.openTime=0;lastNotice=fmt(cell.number)+"번 경품 획득!";dirty=true;updateLockerButtons();
 }
 function refresh(){
  const g=games.get(selected),playing=!!g,locker=selected?.type==="locker";
  $("key-panel").hidden=!playing&&!locker;
  $("key-actions").hidden=!playing;$("locker-grid").hidden=!locker;
  $("key-count").textContent="열쇠 "+(inventory.size?[...inventory].sort((a,b)=>a-b).map(fmt).join(" · "):"—")+"   |   경품 "+claimed.size;
  $("key-result").textContent=playing?(g.s.notice||lastNotice):lastNotice;
  $("drop").disabled=!g||g.s.phase!=="idle"||!g.s.cages.some(c=>c.active);
  $("drop").textContent=g&&g.s.phase!=="idle"?"뽑는 중":g&&!g.s.cages.some(c=>c.active)?"상자 없음":"뽑기";
  $("exit").disabled=!!g&&g.s.phase!=="idle";
 }
 function enter(cab){selected=cab;lastNotice="";dirty=true;if(cab.type==="locker")updateLockerButtons();refresh()}
 function leave(){if(busy())return false;selected=null;lastNotice="";refresh();return true}
 function busy(){const g=games.get(selected);return !!g&&g.s.phase!=="idle"}
 function drop(){const g=games.get(selected);if(g&&start(g.s)){lastNotice="";dirty=true;refresh()}}
 $("drop").onclick=drop;
 function update(dt,x,z){
  const g=games.get(selected);
  if(g){
   const old=g.s.phase;aim(g.s,x,z,dt);advance(g.s,dt);visual(g);
   if(g.s.won!==null){inventory.add(g.s.won);g.s.won=null;dirty=true}
   if(old!==g.s.phase)dirty=true;
  }
  for(const cell of lockerCells)if(cell.open&&!cell.taken){cell.openTime+=dt;cell.door.rotation.y=Math.min(1.5,cell.openTime*2.8);if(cell.openTime>.95){cell.prize.setEnabled(false);cell.taken=true}}
  if(dirty){refresh();dirty=false}
 }
 return {enter,leave,busy,drop,update,hasGame:c=>games.has(c)};
}
