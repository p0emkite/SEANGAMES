import {TransformNode,MeshBuilder,Vector3,Quaternion,Mesh,StandardMaterial,Color3} from "@babylonjs/core";
import {makePhysics,start,step,aim,chute,purchase,prepareCabinet,configurePhysics} from "./key-physics.js";
import {buildPlushGame,visualPlush} from "./plush-cabinet.js";
import {buyPlush,startPlush,updatePlush} from "./plush-physics.js";
import {curve as fingerCurve,clampFingerAngle} from "./claw-geometry.js";
import {canRedeem,redeem} from "./locker-rewards.js";
import {createKeyModel} from "./key-model.js";
import {loadSettings,saveSettings} from "./machine-settings.js";
import {makeTrayCarpet} from "./tray-carpet.js";
import {guards,tray,cageScale,eraserSpec,gantryLowering,keyHeadHole,chuteLiner} from "./cage-geometry.js";
const $=id=>document.getElementById(id);
const fmt=n=>String(n).padStart(2,"0");
export function createKeyGame(scene,f,machines,lockerCells,{sound,mobile=false,onLockerFocus,onReward,onRewardDone}={}){
 const inventory=new Set(),claimed=new Set(),games=new Map();
 const metal=f.material("metal","#c1c9d3"),white=f.material("ivory","#f7f0f4"),black=f.material("trim","#5e5067");
 const carpetMat=makeTrayCarpet(scene);
 const shaftWall=f.material("dark matte chute lining","#191b1e"),shaftFloor=f.material("deep chute floor","#08090b");shaftWall.specularColor=Color3.Black();shaftFloor.specularColor=Color3.Black();
 const eraserMat=f.material("white eraser","#fffefa");
 const gold=f.material("key silver metal","#d1d5d9"),yellow=f.material("cage","#f6cf45"),pink=f.material("cage pink","#f48bb5");
 const group=(name,parent)=>{const g=new TransformNode(name,scene);g.parent=parent;g.metadata={gameplay:true};return g};
 const box=(parent,name,w,h,d,x,y,z,m)=>f.box(parent,name,w,h,d,x,y,z,m);
 const cylinder=(parent,name,diameter,height,x,y,z,m)=>{const o=MeshBuilder.CreateCylinder(name,{diameter,height,tessellation:12},scene);o.parent=parent;o.position.set(x,y,z);o.material=m;return o};
 function rod(parent,name,a,b,thick,mat){
  const A=new Vector3(...a),B=new Vector3(...b),d=B.subtract(A),o=box(parent,name,thick,d.length(),thick,...A.add(B).scale(.5).asArray(),mat);
  o.rotationQuaternion=null;o.rotation.z=-Math.atan2(d.x,d.y);o.rotation.x=Math.atan2(d.z,Math.hypot(d.x,d.y));return o;
 }
 function build(cab,index){
  const s=makePhysics(Array.from({length:25},(_,i)=>index*25+i+1),loadSettings(index));prepareCabinet(s);
  const root=group("key gameplay",cab.root),cages=new Map(),keys=new Map();
  for(const [i,a] of tray.entries()){if(i>=2)continue;const surface=box(root,"tray "+i,...a,carpetMat);if(i<2){const uv=surface.getVerticesData("uv");const positions=surface.getVerticesData("position");if(uv&&positions){for(let j=0;j<uv.length/2;j++){uv[j*2]=(positions[j*3]+a[3])/.24;uv[j*2+1]=(positions[j*3+2]+a[5])/.24}surface.setVerticesData("uv",uv)}}}
  const acrylic=f.material("chute acrylic glass","#e3f9ff",.24),rim=f.material("acrylic edge","#b1e3e9",.66);
  for(const a of guards){box(root,"chute acrylic guard",...a,acrylic);const [w,h,d,x,y,z]=a;box(root,"polished acrylic rim",w+.002,.007,d+.002,x,y+h/2,z,rim)}
  // One continuous dark liner, inset from cabinet surfaces to avoid z-fighting.
  const liner=chuteLiner();
  for(const spec of liner.walls)box(root,"chute interior lining",...spec,shaftWall);
  box(root,"continuous recessed chute bottom",...liner.bottom,shaftFloor);
  for(const c of s.cages){
   const g=group("cage "+fmt(c.number),root),m=c.number%2?yellow:pink;
   g.scaling.setAll(cageScale);f.lattice(g,m);
   box(g,"eraser",...eraserSpec,eraserMat);
   const eraser=f.label(g,fmt(c.number),.055,.030,0,.006,0,"#ffffff","#292929");eraser.rotation.x=Math.PI/2;
   const sidePrint=f.label(g,fmt(c.number),.048,.022,0,-.018,-.039,"#ffffff","#292929");sidePrint.rotation.y=0;
   const rearPrint=f.label(g,fmt(c.number),.048,.022,0,-.018,.039,"#ffffff","#292929");rearPrint.rotation.y=Math.PI;
   box(g,"number plate",.068,.004,.038,0,.055,0,m);
   const tag=f.label(g,fmt(c.number),.061,.030,0,.059,0,c.number%2?"#f6cf45":"#f48bb5","#302d2b");tag.rotation.x=Math.PI/2;
   // Silver ring passes through an outside lattice rail; key protrudes outside the cage.
   const ring=MeshBuilder.CreateTorus("key attachment ring",{diameter:.025,thickness:.0038,tessellation:12},scene);ring.parent=g;ring.position.set(.059,-.013,0);ring.rotation.x=Math.PI/2;ring.material=gold;
   const keyRoot=group("swinging key "+fmt(c.number),root);keyRoot.scaling.setAll(cageScale);keys.set(c.number,keyRoot);
   createKeyModel(scene,f,keyRoot,c.number,{mobile});
   cages.set(c.number,g);
  }
  for(const x of [-.38,.38])box(root,"gantry fixed rail",.015,.018,.59,x,1.60-gantryLowering,0,metal);
  const bridge=group("gantry bridge",root);box(bridge,"cross rail",.81,.022,.024,0,1.58-gantryLowering,0,metal);
  const carriage=group("moving carriage",bridge);box(carriage,"carriage",.13,.068,.11,0,1.535-gantryLowering,0,pink);
  const wire=box(carriage,"claw cable",.006,1,.006,0,1.48-gantryLowering,0,black);
  const head=group("claw head",root);head.scaling.setAll(.60);
  const accent=f.material("claw anodized pink metal","#bf568d");
  cylinder(head,"motor barrel",.061,.070,0,.014,0,metal);
  cylinder(head,"upper metal flange",.071,.013,0,.051,0,metal);
  cylinder(head,"motor accent band",.066,.021,0,.019,0,accent);
  cylinder(head,"lower collar",.075,.020,0,-.032,0,metal);
  cylinder(head,"sliding piston",.021,.064,0,-.045,0,metal);
  cylinder(head,"actuator yoke",.055,.014,0,-.075,0,accent);
  const loop=MeshBuilder.CreateTorus("claw suspension eye",{diameter:.027,thickness:.005,tessellation:12},scene);loop.parent=head;loop.position.y=.071;loop.rotation.x=Math.PI/2;loop.material=metal;
  const arms=[];
  for(let i=0;i<3;i++){
   const pivot=group("claw pivot "+i,head);pivot.rotation.y=i*Math.PI*2/3;
   const finger=group("claw finger",pivot);finger.position.x=.027;finger.position.y=-.035;
   const curve=fingerCurve.map(([x,y])=>new Vector3(x,y,0));
   const tube=MeshBuilder.CreateTube("curved stainless finger",{path:curve,radius:.006,tessellation:8,cap:Mesh.CAP_ALL},scene);tube.parent=finger;tube.scaling.z=.55;tube.material=metal;
   // Rigid clevis and pivot pin; the old fixed diagonal link intersected a rotating finger.
   for(const z of [-.008,.008])box(pivot,"rigid pivot clevis",.020,.038,.005,.027,-.020,z,metal);
   const screw=cylinder(pivot,"pivot rivet",.016,.026,.027,-.035,0,metal);screw.rotation.x=Math.PI/2;
   box(finger,"rigid finger root",.013,.018,.009,.006,-.006,0,metal);
   arms.push(finger);
  }
  const marker=group("claw landing marker",root),mark=new StandardMaterial("landing indicator",scene);mark.disableLighting=true;mark.emissiveColor=new Color3(.1,1,.73);mark.alpha=.86;mark.backFaceCulling=false;
  const ring=MeshBuilder.CreateTorus("landing ring",{diameter:.105,thickness:.004,tessellation:32},scene);ring.parent=marker;ring.material=mark;ring.isPickable=false;
  for(const a of [[.026,.003,.003,-.035,0,0],[.026,.003,.003,.035,0,0],[.003,.003,.026,0,0,-.035],[.003,.003,.026,0,0,.035]])box(marker,"landing crosshair",...a,mark);
  marker.setEnabled(false);return {cab,s,cages,keys,bridge,carriage,wire,head,arms,marker};
 }
 machines.filter(m=>m.type==="key").forEach((cab,i)=>games.set(cab,build(cab,i)));
 machines.filter(m=>m.type==="normal").forEach(cab=>games.set(cab,buildPlushGame(scene,f,cab,mobile)));
 function visual(g){
  if(g.kind==="plush"){visualPlush(g,g.cab===selected);return}
  const s=g.s;g.bridge.position.z=s.z;g.carriage.position.x=s.x;
  g.head.position.set(s.x+(s.swayX||0),s.y,s.z+(s.swayZ||0));g.head.rotationQuaternion=Quaternion.RotationAxis(Vector3.Forward(),s.tiltZ||0).multiply(Quaternion.RotationAxis(Vector3.Right(),s.tiltX||0));g.wire.scaling.y=Math.max(.02,1.50-gantryLowering-s.y);g.wire.position.y=(1.50-gantryLowering+s.y)/2;g.wire.position.x=(s.swayX||0)/2;g.wire.position.z=(s.swayZ||0)/2;g.wire.rotation.z=Math.atan2(s.swayX||0,Math.max(.02,1.50-gantryLowering-s.y));g.wire.rotation.x=-Math.atan2(s.swayZ||0,Math.max(.02,1.50-gantryLowering-s.y));
  let y=.72;for(const c of s.cages){const p=c.body.position;if(c.active&&Math.hypot(p.x-s.x,p.z-s.z)<.055)y=Math.max(y,p.y+.036)}g.marker.position.set(s.x,y+.006,s.z);g.marker.setEnabled(g.cab===selected&&s.phase==="idle"&&s.credits>0);
  for(let i=0;i<g.arms.length;i++)g.arms[i].rotation.set(0,0,clampFingerAngle(s.angles[i]));
  for(const c of s.cages){const o=g.cages.get(c.number);o.setEnabled(c.active);o.position.set(c.body.position.x,c.body.position.y,c.body.position.z);if(!o.rotationQuaternion)o.rotationQuaternion=Quaternion.Identity();o.rotationQuaternion.set(c.body.quaternion.x,c.body.quaternion.y,c.body.quaternion.z,c.body.quaternion.w);const k=g.keys.get(c.number);k.setEnabled(c.active);const q=c.key?.quaternion||c.body.quaternion;if(!k.rotationQuaternion)k.rotationQuaternion=Quaternion.Identity();k.rotationQuaternion.set(q.x,q.y,q.z,q.w);if(c.key)k.position.set(c.key.position.x,c.key.position.y,c.key.position.z);else{const local=new Vector3(.078*cageScale,-.017*cageScale,0),rotated=local.applyRotationQuaternion(o.rotationQuaternion);k.position.copyFrom(o.position.add(rotated))}}
 }
 let selected=null,lastNotice="",dirty=true,sequence=null;
 for(const g of games.values())visual(g);
 function placeUsedKey(used,swing){
  const {key,hanging,ring,scale}=used;const eye=new Vector3(keyHeadHole.x*scale,0,0).applyRotationQuaternion(key.rotationQuaternion).add(key.position);
  ring.position.copyFrom(eye.add(new Vector3(0,-.009*scale,0)));
  hanging.rotation.set(0,0,Math.PI/2+swing);const attachment=new Vector3(.059*scale,-.013*scale,0).applyRotationQuaternion(Quaternion.RotationAxis(Vector3.Forward(),hanging.rotation.z));
  hanging.position.copyFrom(eye.add(new Vector3(0,-.019*scale,0)).subtract(attachment));
 }
 function claim(cell){
  if(sequence||!selected?.cells?.includes(cell)||!inventory.has(cell.number)||claimed.has(cell.number))return;
  const key=createKeyModel(scene,f,cell.door,cell.number,{mobile});const prizeScale=cageScale*.42;key.scaling.setAll(prizeScale);key.rotationQuaternion=Quaternion.RotationAxis(Vector3.Up(),-Math.PI/2);const lock=cell.lockPosition;key.position.copyFrom(lock.add(new Vector3(0,0,-.085)));
 const hanging=group("used key cage "+fmt(cell.number),cell.door);hanging.scaling.setAll(prizeScale);const mat=cell.number%2?yellow:pink;f.lattice(hanging,mat);box(hanging,"eraser",...eraserSpec,eraserMat);box(hanging,"number plate",.068,.004,.038,0,.055,0,mat);const tag=f.label(hanging,fmt(cell.number),.061,.030,0,.059,0,"#ffffff","#302d2b");tag.rotation.x=Math.PI/2;
 const ring=MeshBuilder.CreateTorus("used key connecting ring",{diameter:.025,thickness:.0038,tessellation:16},scene);ring.parent=cell.door;ring.scaling.setAll(prizeScale);ring.rotation.z=Math.PI/2;ring.material=gold;
 const used={key,hanging,ring,scale:prizeScale};cell.usedKey=used;placeUsedKey(used,0);sequence={cell,key,used,time:0,stage:"insert",original:cell.prize.position.clone(),rotation:cell.prize.rotation.clone()};onLockerFocus?.(cell);lastNotice=fmt(cell.number)+"번 사물함 해금 중";dirty=true;
 }
 function refresh(){
  const g=games.get(selected),playing=!!g,locker=selected?.type==="locker",plush=g?.kind==="plush",available=plush?g.s.prizes.some(p=>p.active):g?.s.cages.some(c=>c.active);
  $("key-panel").hidden=!playing;
  $("held-keys").hidden=!!selected||!inventory.size;$("held-keys").textContent="보유 열쇠 · "+[...inventory].sort((a,b)=>a-b).map(fmt).join(" · ");
  $("key-actions").hidden=!playing;
  $("key-count").textContent=plush?"남은 횟수 "+g.s.credits+"회  |  획득 인형 "+g.s.collected+"개":(playing?"남은 횟수 "+g.s.credits+"회  |  ":"")+"열쇠 "+(inventory.size?[...inventory].sort((a,b)=>a-b).map(fmt).join(" · "):"—")+"   |   경품 "+claimed.size;
  $("key-result").textContent=playing?(g.s.notice||lastNotice):lastNotice;
  $("drop").disabled=!g||g.s.phase!=="idle"||g.s.credits<=0||!available;
  $("drop").textContent=g&&g.s.phase!=="idle"?"뽑는 중":g&&!available?"경품 없음":g&&g.s.credits<=0?"횟수 소진":"뽑기";
  $("exit").disabled=!!sequence||!!g&&g.s.phase!=="idle";$("exit").hidden=!!sequence||!selected;
 }
 function enter(cab,cell){if(cab.type==="locker"&&(!cell||!cab.cells.includes(cell)||!canRedeem(inventory,claimed,cell.number)))return false;selected=cab;lastNotice="";dirty=true;if(cab.type==="locker")claim(cell);refresh();return true}
 function leave(){if(busy())return false;games.get(selected)?.marker.setEnabled(false);selected=null;lastNotice="";refresh();return true}
 function busy(){const g=games.get(selected);return !!sequence||!!g&&g.s.phase!=="idle"}
 function drop(){const g=games.get(selected);if(g&&(g.kind==="plush"?startPlush(g.s):start(g.s))){sound?.down();lastNotice="";dirty=true;refresh()}}
 $("drop").onclick=drop;
 function update(dt,x,z){
  const g=games.get(selected);
  if(g){
   const old=g.s.phase;if(g.kind==="plush")updatePlush(g.s,dt,x,z);else{aim(g.s,x,z,dt);step(g.s,dt)}visual(g);
   if(g.s.won.length){if(g.kind!=="plush")for(const n of g.s.won)inventory.add(n);else playChime(true);g.s.won.length=0;dirty=true}
   if(old!==g.s.phase){if(g.s.phase==="lift")sound?.up();if(old==="assist"&&g.s.phase==="descend")sound?.down();dirty=true}
  }
  if(sequence){
   const a=sequence,c=a.cell;a.time+=dt;const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
   if(a.stage==="insert"){a.key.position.z=c.lockPosition.z-.085+(.085-.050*a.used.scale)*ease(a.time/.48);placeUsedKey(a.used,0);if(a.time>=.48){a.stage="turn";a.time=0}}
   else if(a.stage==="turn"){a.key.rotationQuaternion=Quaternion.RotationAxis(Vector3.Up(),-Math.PI/2).multiply(Quaternion.RotationAxis(Vector3.Right(),Math.PI/2*ease(a.time/.40)));placeUsedKey(a.used,0);if(a.time>=.40){redeem(inventory,claimed,c.number);c.open=true;a.stage="door";a.time=0;playChime(false);dirty=true}}
   else if(a.stage==="door"){c.door.rotation.y=1.48*ease(a.time/.65);placeUsedKey(a.used,.14*Math.sin(a.time/.65*Math.PI)*Math.exp(-a.time));if(a.time>=.65){placeUsedKey(a.used,0);a.stage="prize";a.time=0;onReward?.(c);playChime(true);$("reward-title").textContent="상품 획득!";$("reward-name").textContent=fmt(c.number)+"번 · "+c.rewardName;$("reward-overlay").hidden=false;lastNotice=fmt(c.number)+"번 상품 획득!";dirty=true}}
   else if(a.stage==="prize"){c.prize.rotation.y=a.rotation.y+a.time*.60;}
  }
  if(dirty){refresh();dirty=false}
 }
 function playChime(reward){try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;const ac=new AudioContext();ac.resume().catch(()=>{});const notes=reward?[523.25,659.25,783.99,1046.5]:[185,280];for(const [i,hz] of notes.entries()){const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+i*.09;o.type=reward?"sine":"triangle";o.frequency.value=hz;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.085,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+.20);o.connect(v);v.connect(ac.destination);o.start(t);o.stop(t+.22)}setTimeout(()=>ac.close().catch(()=>{}),1000)}catch{}}
 $("reward-confirm").onclick=()=>{if(sequence?.stage!=="prize")return;const a=sequence,c=a.cell;c.prize.rotation.copyFrom(a.rotation);c.prize.position.copyFrom(a.original);c.prize.setEnabled(false);c.taken=true;sequence=null;$("reward-overlay").hidden=true;onRewardDone?.(c);dirty=true;refresh()};
 return {enter,leave,busy,drop,update,qaSnapshot:c=>{const g=games.get(c);if(!g)return null;const s=g.s;return {phase:s.phase,credits:s.credits,x:s.x,y:s.y,z:s.z,attempts:s.attempts,collected:s.collected??0,jointError:s.peakJointError??0,tiltX:s.tiltX??0,tiltZ:s.tiltZ??0}},owns:n=>canRedeem(inventory,claimed,n),operatorMachines:()=>[...games.values()].filter(g=>g.kind!=="plush").map((g,i)=>({id:i,name:g.cab.name,attempts:g.s.attempts,config:{...g.s.config}})),configure:(id,config)=>{const g=[...games.values()].filter(g=>g.kind!=="plush")[id];if(!g||!configurePhysics(g.s,config))return false;return saveSettings(id,g.s.config)},hasGame:c=>games.has(c),buy:(c,n)=>{const g=games.get(c);return !!g&&(g.kind==="plush"?buyPlush(g.s,n):purchase(g.s,n))},credits:c=>games.get(c)?.s.credits??0};
}
