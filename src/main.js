import "./style.css";
import {version} from "../package.json";
import {createUpdateMonitor} from "./updates.js";
import {Engine,Scene,UniversalCamera,Vector3,Color3,Color4,Mesh,Matrix} from "@babylonjs/core";
import {createFactory} from "./machines.js";
import {buildPlushCabinet} from "./plush-cabinet.js";
import {initPlushPhysics} from "./plush-physics.js";
import {installLockerPrizes} from "./locker-prizes.js";
import {viewedTarget,actionForTarget,rewardDistance,eyeHeight} from "./interaction.js";
import {installLockerAdmin} from "./locker-admin.js";
import {installOperatorPanel} from "./operator-panel.js";
import {keyCabinetHeight,gantryLowering} from "./cage-geometry.js";
import {createKeyGame} from "./key-game.js";
import {createJoystick} from "./joystick.js";
import {fixedPlayRadius,screenToCabinet} from "./play-view.js";
import {applyMachineFinishes,refineGlass} from "./machine-surfaces.js";
import {createPlayAudio} from "./play-audio.js";
import {createRoom} from "./room.js";
import {installPolyHaven} from "./polyhaven.js";
import {setupGraphics,upgradeMaterials,installCabinetModels} from "./graphics.js";
const $=id=>document.getElementById(id);
$("game-version").textContent=`v${version}`;
const updater=createUpdateMonitor({version,build:__SEAN_BUILD_ID__},{enabled:import.meta.env.PROD});
async function init(){
 await initPlushPhysics();
 const canvas=$("world");
 const mobile=matchMedia("(pointer:coarse)").matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const safe=mobile&&new URLSearchParams(location.search).get("compat")==="1";
 const engine=new Engine(canvas,!mobile,{preserveDrawingBuffer:false,stencil:!mobile,antialias:!mobile,disableWebGL2Support:mobile,powerPreference:mobile?"low-power":"high-performance"},false);
 engine.setHardwareScalingLevel(mobile?(safe?1.8:1.25):1);
 document.documentElement.dataset.renderer=mobile?(safe?"mobile-safe":"mobile-webgl1"):"desktop-pbr";
 let recoveryTimer=null;
 function recover(){
  if(mobile&&!safe){const url=new URL(location.href);url.searchParams.set("compat","1");location.replace(url.href);return}
  $("error").hidden=false;$("error").textContent="그래픽 연결이 끊겼습니다. 다른 탭을 닫고 새로고침하거나 Safari에서 열어 주세요.";
 }
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();document.documentElement.dataset.renderState="context-lost";$("error").hidden=false;$("error").textContent="그래픽 연결 복구 중…";clearTimeout(recoveryTimer);recoveryTimer=setTimeout(recover,1800)});
 canvas.addEventListener("webglcontextrestored",()=>{clearTimeout(recoveryTimer);$("error").hidden=true;document.documentElement.dataset.renderState="restored";engine.resize()});
 const scene=new Scene(engine);scene.clearColor=new Color4(.16,.17,.19,1);scene.ambientColor=new Color3(.39,.39,.39);scene.collisionsEnabled=true;
 if(!mobile)setupGraphics(scene);
 const f=createFactory(scene,{mobile,safe}),room=createRoom(scene,f,{mobile,safe});
 const camera=new UniversalCamera("player",new Vector3(0,1.62,-5.5),scene);camera.setTarget(new Vector3(0,1.62,3));camera.minZ=.05;camera.maxZ=45;camera.fov=1.04;camera.speed=.24;camera.inertia=0;camera.angularSensibility=3200;camera.checkCollisions=true;camera.ellipsoid=new Vector3(.24,.72,.24);camera.keysUp=[87,38];camera.keysDown=[83,40];camera.keysLeft=[65,37];camera.keysRight=[68,39];camera.inputs.clear();scene.activeCamera=camera;
 const specs=[
 {name:"열쇠뽑기 01",sign:"KEY BOX",type:"key",x:-2.86,z:5.7,color:"#d88db8"},
 {name:"열쇠뽑기 02",sign:"KEY BOX",type:"key",x:-2.44,z:5.7,color:"#d88db8"},
 {name:"미니뽑기 01",sign:"MINI",type:"mini",x:-4.25,z:-3.8,rot:-Math.PI/2,color:"#a5bde5"},
 {name:"미니뽑기 02",sign:"MINI",type:"mini",x:-4.25,z:-2.9,rot:-Math.PI/2,color:"#c4aadf"},
 {name:"미니뽑기 03",sign:"MINI",type:"mini",x:-4.25,z:-2,rot:-Math.PI/2,color:"#e9adc6"},
 {name:"일반뽑기 01",sign:"PLUSH",type:"normal",x:4.2,z:-3.4,rot:Math.PI/2,color:"#9fcfc8"},
 {name:"일반뽑기 02",sign:"PLUSH",type:"normal",x:4.2,z:-2.3,rot:Math.PI/2,color:"#e5b3ce"},
 {name:"일반뽑기 03",sign:"PLUSH",type:"normal",x:4.2,z:-1.2,rot:Math.PI/2,color:"#d4b8e8"},
 {name:"일반뽑기 04",sign:"PLUSH",type:"normal",x:4.2,z:-.1,rot:Math.PI/2,color:"#a8cae6"}
 ];
 const machines=specs.map(cfg=>cfg.type==="normal"?buildPlushCabinet(scene,f,cfg):f.machine(cfg));
 const keyCabinets=machines.filter(m=>m.type==="key");
 const zone=f.keyLockerZone(keyCabinets);
 await installLockerPrizes(scene,zone.cells);
 machines.push(...zone.banks);
 machines.push(f.kuji({name:"쿠지 경품 코너",type:"kuji",x:2.4,z:5.7,color:"#bda8d6"}));
 const targets=machines.flatMap(m=>{if(m.type==="locker")return m.cells.map(cell=>({machine:m,cell,center:cell.viewCenter.asArray(),normal:[0,0,-1],width:cell.viewWidth,height:cell.viewHeight}));const s=m.root.scaling.x,h=m.type==="mini"?1.48:m.type==="kuji"?1.92:m.type==="key"?keyCabinetHeight:1.88,w=m.type==="mini"?.65:m.type==="kuji"?2.08:.93;const pos=m.root.position.add(m.front.scale((m.type==="kuji"?.41:.38)*s));pos.y=m.root.position.y+h*s/2;return [{machine:m,center:pos.asArray(),normal:m.front.asArray(),width:w*s,height:h*s}]});
 const sound=createPlayAudio();
 const keyGame=createKeyGame(scene,f,machines,zone.cells,{sound,mobile,onLockerFocus:focusLocker,onReward:showReward,onRewardDone:finishReward});
 for(const cab of keyCabinets)cab.root.metadata={...cab.root.metadata,gameplay:true};
 if(!mobile){upgradeMaterials(scene);await installCabinetModels(scene,machines);room.addShadows()}
 else{
  // Batch static opaque decorations only; preserve each moving door, floor, wall and collider.
  const groups=new Map();
  for(const mesh of [...scene.meshes]){
   if(mesh.checkCollisions||!mesh.isVisible||!mesh.material||mesh.material.alpha<.99||mesh.material.diffuseTexture||mesh.name==="map boundary")continue;
   let moving=false;for(let parent=mesh.parent;parent;parent=parent.parent)if(parent.name==="automatic sliding leaf"||parent.metadata?.gameplay){moving=true;break}
   if(moving)continue;
   const key=mesh.material.uniqueId;const group=groups.get(key)||[];group.push(mesh);groups.set(key,group);
  }
  for(const group of groups.values())for(let i=0;i<group.length;i+=80){
   const batch=group.slice(i,i+80);if(batch.length<2)continue;
   try{for(const mesh of batch)mesh.computeWorldMatrix(true);const merged=Mesh.MergeMeshes(batch,true,false);if(merged){merged.name="mobile static batch";merged.checkCollisions=false;merged.isPickable=false;merged.freezeWorldMatrix()}}catch(e){console.warn("Static batch skipped",e)}
  }
  scene.skipPointerMovePicking=true;scene.skipPointerDownPicking=true;scene.skipPointerUpPicking=true;
  for(const mesh of scene.meshes)if(!mesh.checkCollisions&&mesh.name!=="door glass")mesh.isPickable=false;
 }
 let selected=null,near=null,nearCell=null,saved=null,drag=null,lockFailed=false,paying=false,orbit=null,operatorOpen=false,rewardView=null,crouched=false;
 applyMachineFinishes(scene,{mobile});refineGlass(scene,{mobile});
 const paymentAudio=new Audio(import.meta.env.BASE_URL+"audio/payment.mp3");paymentAudio.preload="auto";
 const keys=new Set(),coarse=mobile,joystick=createJoystick(canvas);
 const locked=()=>document.pointerLockElement===canvas;
 const active=()=>!selected&&!operatorOpen;
 const pitch=1.553;
 function rotate(dx,dy){camera.rotation.y+=dx*.0026;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x+dy*.0026));camera.rotation.z=0}
 function stop(){joystick.reset();drag=null;keys.clear();camera.cameraDirection.setAll(0);camera.cameraRotation.setAll(0)}
 function syncUI(){
  updater.setSafe(!selected&&!operatorOpen);
  document.body.classList.toggle("fps-locked",locked());
  updatePrompt();
  $("exit").hidden=!selected||selected.type==="locker";$("top-view").hidden=!orbit;
 }
 function updatePrompt(){const enabled=!selected&&!operatorOpen;const target=enabled?getTarget():null;const action=actionForTarget(target,keyGame.owns,keyGame.hasGame,keyGame.credits);near=action?target.machine:null;nearCell=action?target.cell??null:null;$("crosshair").hidden=!enabled;$("crouch").hidden=!coarse||!enabled;$("inspect").hidden=!action;if(action){$("inspect-name").textContent=action.title;$("inspect-action").textContent=action.action;$("inspect-key").textContent=coarse?"터치":"E"} }
 function getTarget(){camera.computeWorldMatrix(true);const ray=camera.getForwardRay();return viewedTarget(ray.origin.asArray(),ray.direction.asArray(),targets)}
 function toggleCrouch(){if(!active())return;crouched=!crouched;$("crouch").setAttribute("aria-pressed",String(crouched));$("crouch").textContent=crouched?"일어서기":"앉기"}
 $("crouch").onclick=toggleCrouch;
 function requestLock(){if(coarse||selected||operatorOpen||locked())return;try{const p=canvas.requestPointerLock();if(p&&typeof p.catch==="function")p.catch(()=>{lockFailed=true})}catch(e){lockFailed=true}}
 document.addEventListener("pointerlockchange",()=>{if(!locked())stop();else lockFailed=false;syncUI()});
 document.addEventListener("pointerlockerror",()=>{lockFailed=true});
 document.addEventListener("mousemove",e=>{if(locked()&&!selected)rotate(e.movementX,e.movementY)});
 function restoreRoof(){if(orbit?.roof)for(const [mesh,material,visibility] of orbit.roof){mesh.material=material;mesh.visibility=visibility}}
 function setOrbit(){
  if(!orbit)return;
  const {target,elevation,radius}=orbit,azimuth=orbit.azimuth+(orbit.baseAzimuth||0),c=Math.cos(elevation);
  camera.position.set(target.x+Math.sin(azimuth)*c*radius,target.y+Math.sin(elevation)*radius,target.z-Math.cos(azimuth)*c*radius);camera.setTarget(target);
  const top=Math.max(0,Math.min(1,(elevation-.65)/.45));
  for(const [mesh,material,visibility] of orbit.roof){mesh.visibility=visibility*(1-.95*top);if(mesh.material!==material)mesh.material=material}
 }
 function fitGame(){const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);return selected?.type==="normal"?Math.max(1.65,.65/(Math.tan(.45)*Math.min(1,aspect))*1.12):fixedPlayRadius(aspect)}
 function startGame(){
  paying=false;$("payment-menu").hidden=true;$("credit-end").hidden=true;camera.layerMask=0x10000000;camera.checkCollisions=false;
  // A dedicated camera layer displays only the selected machine, not surrounding lockers or room.
  for(const mesh of selected.root.getChildMeshes())mesh.layerMask|=0x10000000;
  const target=selected.root.position.clone();target.y+=selected.type==="normal"?1.04:.49-gantryLowering*selected.root.scaling.y/2;
  const roof=selected.root.getChildMeshes().filter(m=>{if(["top","header lower trim","KEY BOX","SEAN TOYS","header lamp","gantry fixed rail","claw cable"].includes(m.name))return true;for(let n=m.parent;n&&n!==selected.root;n=n.parent)if(["gantry bridge","moving carriage","claw head"].includes(n.name))return true;return false}).map(m=>[m,m.material,m.visibility]);
  camera.fov=.90;orbit={target,azimuth:0,baseAzimuth:-(selected.root.rotation.y||0),elevation:.24,radius:fitGame(),roof};setOrbit();
  keyGame.enter(selected);sound.enter();syncUI();
 }
 function showPayment(){
  restoreRoof();if(orbit&&selected)for(const mesh of selected.root.getChildMeshes())mesh.layerMask&=~0x10000000;
  paying=true;orbit=null;camera.layerMask=saved.layerMask;$("credit-end").hidden=true;keyGame.leave();camera.checkCollisions=false;
  if(selected.type==="normal"){
   const target=selected.root.position.add(new Vector3(0,.95,0));camera.position.copyFrom(target.add(selected.front.scale(1.65)));camera.setTarget(target);camera.fov=.85;
   $("payment-menu").hidden=false;positionPayment();syncUI();return;
  }
  const screen=zone.paymentScreen;screen.computeWorldMatrix(true);
  const target=screen.getAbsolutePosition().clone();
  const aspect=Math.max(.3,canvas.clientWidth/Math.max(1,canvas.clientHeight));
  const distance=Math.max(.27,.143/(2*Math.tan(.36)*aspect)*1.18);
  camera.position.copyFrom(target.add(new Vector3(0,0,-distance)));camera.setTarget(target);camera.fov=.72;
  $("payment-menu").hidden=false;positionPayment();syncUI();
 }
 function positionPayment(){
  if(!paying)return;
  if(selected?.type==="normal"){const el=$("payment-menu"),w=Math.min(300,canvas.clientWidth*.8),h=Math.min(200,canvas.clientHeight*.4);el.style.left=(canvas.clientWidth-w)/2+"px";el.style.top=(canvas.clientHeight-h)/2+"px";el.style.width=w+"px";el.style.height=h+"px";return;}
  const target=zone.paymentScreen.getAbsolutePosition(),matrix=scene.getTransformMatrix();
  const viewport=camera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight());
  const rect=canvas.getBoundingClientRect();
  const a=Vector3.Project(target.add(new Vector3(-.0715,.0355,0)),Matrix.Identity(),matrix,viewport),b=Vector3.Project(target.add(new Vector3(.0715,-.0355,0)),Matrix.Identity(),matrix,viewport);
  const sx=rect.width/engine.getRenderWidth(),sy=rect.height/engine.getRenderHeight(),el=$("payment-menu");
  if(!Number.isFinite(a.x+b.x)||Math.abs(b.x-a.x)<5)return;
  el.style.left=rect.left+Math.min(a.x,b.x)*sx+"px";el.style.top=rect.top+Math.min(a.y,b.y)*sy+"px";
  el.style.width=Math.abs(b.x-a.x)*sx+"px";el.style.height=Math.abs(b.y-a.y)*sy+"px";
 }
 function focusLocker(cell){cell.door.computeWorldMatrix(true);const pos=Vector3.TransformCoordinates(cell.lockPosition,cell.door.getWorldMatrix());camera.position.copyFrom(pos.add(new Vector3(-.08,.045,-.52)));camera.setTarget(pos.add(new Vector3(-.08,0,.02)));camera.fov=.80;}
 function showReward(cell){const meshes=cell.prize.getChildMeshes();rewardView={mask:camera.layerMask,clear:scene.clearColor.clone(),position:camera.position.clone(),rotation:camera.rotation.clone(),fov:camera.fov,meshes:meshes.map(m=>[m,m.layerMask])};for(const m of meshes)m.layerMask|=0x20000000;camera.layerMask=0x20000000;scene.clearColor=new Color4(.065,.048,.085,1);cell.prize.computeWorldMatrix(true);const target=cell.prize.getAbsolutePosition().clone();let radius=.035;for(const mesh of meshes){mesh.computeWorldMatrix(true);for(const p of mesh.getBoundingInfo().boundingBox.vectorsWorld)radius=Math.max(radius,Vector3.Distance(p,target))}rewardView.target=target;rewardView.radius=radius;fitReward();}
 function fitReward(){if(!rewardView)return;const {target,radius}=rewardView;camera.fov=.65;const distance=rewardDistance(radius,canvas.clientWidth/Math.max(1,canvas.clientHeight),camera.fov);camera.position.copyFrom(target.add(new Vector3(0,.025,-distance)));camera.setTarget(target)}
 function finishReward(){if(!rewardView)return;for(const [m,mask] of rewardView.meshes)m.layerMask=mask;camera.layerMask=rewardView.mask;scene.clearColor=rewardView.clear;camera.position.copyFrom(rewardView.position);camera.rotation.copyFrom(rewardView.rotation);camera.fov=rewardView.fov;rewardView=null;leave();requestLock()}
 const lockerAdmin=installLockerAdmin(scene,zone.cells);
 const operator=installOperatorPanel(keyGame,{lockerAdmin,getLockerTarget:()=>selected?null:getTarget()?.cell,canOpen:()=>!selected||!!orbit&&!paying&&!keyGame.busy(),onOpen:()=>{operatorOpen=true;$("operator-backdrop").hidden=false;stop();if(locked())document.exitPointerLock();syncUI()},onClose:()=>{operatorOpen=false;$("operator-backdrop").hidden=true;syncUI();canvas.focus()}});
 function interact(){
  if(operatorOpen)return;if(selected){leave();return}updatePrompt();if(!near)return;
  const cell=nearCell;selected=near;saved={position:camera.position.clone(),rotation:camera.rotation.clone(),fov:camera.fov,layerMask:camera.layerMask};stop();if(locked())document.exitPointerLock();
  if(keyGame.hasGame(selected)){if(keyGame.credits(selected)>0)startGame();else showPayment();return}
  if(selected.type==="locker"){camera.checkCollisions=false;keyGame.enter(selected,cell);syncUI();return}
  const portrait=canvas.clientHeight>canvas.clientWidth,isLocker=false;
  camera.position.copyFrom(selected.root.position.add(selected.front.scale(isLocker?(portrait?2.35:1.70):1.40)));
  camera.position.y=isLocker?1.40:selected.type==="mini"?1.30:1.55;camera.fov=isLocker?(portrait?1.25:1.04):saved.fov;
  const target=selected.root.position.clone();target.y=isLocker?1.00:selected.height*.67;camera.setTarget(target);keyGame.enter(selected,cell);syncUI();
 }
 for(const btn of document.querySelectorAll("[data-purchase]"))btn.onclick=()=>{
  if(!paying||!selected||!keyGame.buy(selected,Number(btn.dataset.purchase)))return;
  paymentAudio.currentTime=0;paymentAudio.play().catch(()=>{});startGame();
 };
 function leave(){
  if(!selected||!keyGame.leave())return;
  restoreRoof();sound.leave();if(orbit)for(const mesh of selected.root.getChildMeshes())mesh.layerMask&=~0x10000000;
  paying=false;orbit=null;$("payment-menu").hidden=true;$("credit-end").hidden=true;selected=null;camera.checkCollisions=true;
  camera.layerMask=saved.layerMask;camera.position.copyFrom(saved.position);camera.rotation.copyFrom(saved.rotation);camera.fov=saved.fov;stop();syncUI();canvas.focus()
 }
 $("inspect").onclick=interact;$("exit").onclick=leave;
 $("buy-more").onclick=()=>{if(orbit&&!keyGame.busy()){stop();showPayment()}};
 $("quit-play").onclick=leave;
 $("top-view").onclick=()=>{if(orbit){orbit.elevation=orbit.elevation>1.3?.24:1.553;setOrbit()}};
 const movement=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","ShiftLeft","ShiftRight"]);
 window.addEventListener("keydown",e=>{
  if(e.shiftKey&&e.code==="KeyA"&&!e.repeat){if(operator.toggle()){e.preventDefault();return}}if(operatorOpen)return;
  if((e.code==="ControlLeft"||e.code==="ControlRight")&&!e.repeat&&active()){e.preventDefault();toggleCrouch();return}
  if(e.code==="Escape"&&selected){leave();return}
  if(e.code==="KeyE"&&!e.repeat){e.preventDefault();interact();return}
  if(selected&&!paying&&keyGame.hasGame(selected)&&e.code==="Space"){e.preventDefault();if(!e.repeat)keyGame.drop();return}
  if((active()||(!paying&&keyGame.hasGame(selected)))&&movement.has(e.code)){e.preventDefault();keys.add(e.code)}
 });
 window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",stop);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
 canvas.addEventListener("pointerdown",e=>{
  if(operatorOpen||keyGame.busy()&&!orbit||paying||!$("credit-end").hidden)return;
  if(coarse){
   if(selected&&!orbit)return;e.preventDefault();const rect=canvas.getBoundingClientRect();
   if(e.clientX<rect.left+rect.width*.52){joystick.begin(e);return}
   if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}return
  }
  if(orbit){if(e.button===0){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}return}
  if(selected){if(e.button===2)leave();return}
  if(!locked()&&!lockFailed){canvas.focus();requestLock();return}
  if(lockFailed){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
 });
 canvas.addEventListener("contextmenu",e=>e.preventDefault());
 canvas.addEventListener("pointermove",e=>{
  if(joystick.move(e))return;if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(orbit){orbit.azimuth=Math.max(-Math.PI/2,Math.min(Math.PI/2,orbit.azimuth-dx*.007));orbit.elevation=Math.max(-.10,Math.min(1.553,orbit.elevation+dy*.006));setOrbit()}
  else if(!selected)rotate(dx*1.45,dy*1.45);
  drag.x=e.clientX;drag.y=e.clientY
 });
 canvas.addEventListener("wheel",e=>{if(!orbit)return;e.preventDefault()},{passive:false});
 for(const evt of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(evt,e=>{joystick.end(e);if(drag?.id===e.pointerId)drag=null});
 scene.onBeforeRenderObservable.add(()=>{
  const dt=Math.min(engine.getDeltaTime(),50)*.001;room.updateDoor(camera.position,dt);
  const up=keys.has("KeyW")||keys.has("ArrowUp"),down=keys.has("KeyS")||keys.has("ArrowDown"),left=keys.has("KeyA")||keys.has("ArrowLeft"),right=keys.has("KeyD")||keys.has("ArrowRight");
  let x=Number(right)-Number(left)+joystick.x,z=Number(up)-Number(down)-joystick.y;
  const len=Math.hypot(x,z);if(len>1){x/=len;z/=len}
  if(operatorOpen)return;
  if(paying){positionPayment();return}
  if(orbit){const input=screenToCabinet(x,z,orbit.azimuth);keyGame.update(dt,input.x,input.z);const ended=keyGame.credits(selected)===0&&!keyGame.busy();if(ended&&$("credit-end").hidden)stop();$("credit-end").hidden=!ended;}
  else keyGame.update(dt,x,z);
  if(selected)return;
  camera.position.y=eyeHeight(camera.position.y,crouched,dt);camera.ellipsoid.y=crouched?.44:.72;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x));
  const front=new Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y)),side=new Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
  const v=front.scale(z).add(side.scale(x));
  if(v.lengthSquared()>0){const speed=crouched?.95:keys.has("ShiftLeft")||keys.has("ShiftRight")?3.6:2.0;camera.cameraDirection.addInPlace(v.scale(dt*speed))}
  updatePrompt();

 });
 // QA camera placement only in local development / explicit test build.
 if(import.meta.env.MODE==="qa"&&new URLSearchParams(location.search).get("qa")==="1"){
  window.__seanQA={lookAtMachine(name){if(selected)return false;const m=machines.find(x=>x.name===name);if(!m)return false;const target=m.root.position.clone();target.y=m.type==="normal"?1.15:.48;camera.position.copyFrom(target.add(m.front.scale(m.type==="normal"?1.45:1.0)));camera.setTarget(target);camera.computeWorldMatrix(true);updatePrompt();return true},snapshot:()=>({selected:selected?.name??null,paying,orbit:!!orbit,phase:keyGame.qaSnapshot(selected),render:document.documentElement.dataset.renderState})};
 }
 syncUI();canvas.focus();engine.resize();
 let frames=0,optionalStarted=false,renderFailed=false;
 function startOptional(){
  if(optionalStarted)return;optionalStarted=true;
  if(!safe)installPolyHaven(scene,{mobile}).then(status=>{document.documentElement.dataset.polyhavenWall=status.wall?"loaded":"fallback";document.documentElement.dataset.polyhavenFloor=status.floor?"loaded":"fallback";console.info("Poly Haven surfaces",status)}).catch(console.warn);
  // No physical game is active yet; mobile does not allocate a Havok world.
  // Cannon-es owns the claw simulation; do not allocate an unused Havok world.
 }
 engine.runRenderLoop(()=>{
  if(renderFailed||document.hidden||document.documentElement.dataset.renderState==="context-lost")return;
  try{
   scene.render();
   if(++frames===1){document.documentElement.dataset.renderState="rendered";$("error").hidden=true}
   if(frames===30)setTimeout(()=>{if(document.documentElement.dataset.renderState!=="context-lost")startOptional()},500);
  }catch(e){renderFailed=true;console.error("Render failure",e);document.documentElement.dataset.renderState="failed";$("error").hidden=false;$("error").textContent="3D 화면을 표시하지 못했습니다. ("+String(e?.message||e).slice(0,160)+")";if(mobile&&!safe)setTimeout(recover,500)}
 });
 function resize(){engine.resize();if(orbit){orbit.radius=fitGame();setOrbit()}if(paying)showPayment();if(rewardView)fitReward()}
 window.addEventListener("resize",resize);window.visualViewport?.addEventListener("resize",resize);
 setTimeout(()=>{if(!frames&&!renderFailed&&document.documentElement.dataset.renderState!=="context-lost"){$("error").hidden=false;$("error").textContent="3D 화면을 불러오지 못했습니다. 새로고침해 주세요."}},12000);

}
init().catch(e=>{console.error(e);const url=new URL(location.href);if((matchMedia("(pointer:coarse)").matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent))&&url.searchParams.get("compat")!=="1"){url.searchParams.set("compat","1");location.replace(url.href);return}$("error").hidden=false;$("error").textContent="3D 엔진을 초기화할 수 없습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요. "+e.message});
