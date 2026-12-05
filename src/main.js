import "./style.css";
import {version} from "../package.json";
import {Engine,Scene,UniversalCamera,Vector3,Color3,Color4,Mesh} from "@babylonjs/core";
import {createFactory} from "./machines.js";
import {createKeyGame} from "./key-game.js";
import {createJoystick} from "./joystick.js";
import {createRoom} from "./room.js";
import {installPolyHaven} from "./polyhaven.js";
import {setupGraphics,upgradeMaterials,installCabinetModels} from "./graphics.js";
const $=id=>document.getElementById(id);
$("game-version").textContent=`v${version}`;
async function init(){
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
 {name:"열쇠뽑기 01",sign:"KEY BOX",type:"key",x:-2.8825,z:5.7,color:"#d88db8"},
 {name:"열쇠뽑기 02",sign:"KEY BOX",type:"key",x:-2.4175,z:5.7,color:"#d88db8"},
 {name:"미니뽑기 01",sign:"MINI",type:"mini",x:-4.25,z:-3.8,rot:-Math.PI/2,color:"#a5bde5"},
 {name:"미니뽑기 02",sign:"MINI",type:"mini",x:-4.25,z:-2.9,rot:-Math.PI/2,color:"#c4aadf"},
 {name:"미니뽑기 03",sign:"MINI",type:"mini",x:-4.25,z:-2,rot:-Math.PI/2,color:"#e9adc6"},
 {name:"일반뽑기 01",sign:"PLUSH",type:"normal",x:4.2,z:-3.4,rot:Math.PI/2,color:"#9fcfc8"},
 {name:"일반뽑기 02",sign:"PLUSH",type:"normal",x:4.2,z:-2.3,rot:Math.PI/2,color:"#e5b3ce"},
 {name:"일반뽑기 03",sign:"PLUSH",type:"normal",x:4.2,z:-1.2,rot:Math.PI/2,color:"#d4b8e8"},
 {name:"일반뽑기 04",sign:"PLUSH",type:"normal",x:4.2,z:-.1,rot:Math.PI/2,color:"#a8cae6"}
 ];
 const machines=specs.map(f.machine);
 const keyCabinets=machines.filter(m=>m.type==="key");
 const zone=f.keyLockerZone(keyCabinets);
 machines.push(...zone.banks);
 machines.push(f.kuji({name:"쿠지 경품 코너",type:"kuji",x:2.4,z:5.7,color:"#bda8d6"}));
 const keyGame=createKeyGame(scene,f,machines,zone.cells);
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
 let selected=null,near=null,saved=null,drag=null,lockFailed=false;
 const keys=new Set(),coarse=mobile,joystick=createJoystick(canvas);
 const locked=()=>document.pointerLockElement===canvas;
 const active=()=>!selected;
 const pitch=1.553;
 function rotate(dx,dy){camera.rotation.y+=dx*.0026;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x+dy*.0026));camera.rotation.z=0}
 function stop(){joystick.reset();drag=null;keys.clear();camera.cameraDirection.setAll(0);camera.cameraRotation.setAll(0)}
 function syncUI(){
  document.body.classList.toggle("fps-locked",locked());
  $("inspect").hidden=!near||!!selected||(!coarse&&!locked());
  $("exit").hidden=!selected;
 }
 function requestLock(){if(coarse||selected||locked())return;try{const p=canvas.requestPointerLock();if(p&&typeof p.catch==="function")p.catch(()=>{lockFailed=true})}catch(e){lockFailed=true}}
 document.addEventListener("pointerlockchange",()=>{if(!locked())stop();else lockFailed=false;syncUI()});
 document.addEventListener("pointerlockerror",()=>{lockFailed=true});
 document.addEventListener("mousemove",e=>{if(locked()&&!selected)rotate(e.movementX,e.movementY)});
 function interact(){
  if(selected){leave();return}if(!near)return;
  selected=near;saved={position:camera.position.clone(),rotation:camera.rotation.clone(),fov:camera.fov};stop();if(locked())document.exitPointerLock();
  const isKey=keyGame.hasGame(selected),isLocker=selected.type==="locker";
  const portrait=canvas.clientHeight>canvas.clientWidth;
  camera.position.copyFrom(selected.root.position.add(selected.front.scale(isKey?(portrait?1.02:.83):isLocker?(portrait?2.35:1.70):1.40)));
  camera.position.y=isKey?1.62:isLocker?1.40:selected.type==="mini"?1.30:1.55;
  camera.fov=isKey?(portrait?1.05:.84):isLocker?(portrait?1.25:1.04):saved.fov;
  const target=selected.root.position.clone();target.y=isKey?1.32:isLocker?1.00:selected.height*.67;camera.setTarget(target);
  keyGame.enter(selected);syncUI();
 }
 function leave(){if(!selected||!keyGame.leave())return;selected=null;camera.position.copyFrom(saved.position);camera.rotation.copyFrom(saved.rotation);camera.fov=saved.fov;stop();syncUI();canvas.focus()}
 $("inspect").onclick=interact;$("exit").onclick=leave;
 const movement=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","ShiftLeft","ShiftRight"]);
 window.addEventListener("keydown",e=>{
  if(e.code==="Escape"&&selected){leave();return}
  if(e.code==="KeyE"&&!e.repeat){e.preventDefault();interact();return}
  if(selected&&keyGame.hasGame(selected)&&e.code==="Space"){e.preventDefault();if(!e.repeat)keyGame.drop();return}
  if((active()||keyGame.hasGame(selected))&&movement.has(e.code)){e.preventDefault();keys.add(e.code)}
 });
 window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",stop);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
 canvas.addEventListener("pointerdown",e=>{
  if(coarse){
   if(selected&&!keyGame.hasGame(selected))return;
   e.preventDefault();
   const rect=canvas.getBoundingClientRect();
   if(e.clientX<rect.left+rect.width*.52){joystick.begin(e);return}
   if(!selected&&!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
   return;
  }
  if(selected){if(e.button===2)leave();return}
  if(!locked()&&!lockFailed){canvas.focus();requestLock();return}
  if(lockFailed){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
 });
 canvas.addEventListener("contextmenu",e=>e.preventDefault());
 canvas.addEventListener("pointermove",e=>{if(joystick.move(e))return;if(drag?.id!==e.pointerId||selected)return;rotate((e.clientX-drag.x)*1.45,(e.clientY-drag.y)*1.45);drag.x=e.clientX;drag.y=e.clientY});
 for(const evt of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(evt,e=>{joystick.end(e);if(drag?.id===e.pointerId)drag=null});
 scene.onBeforeRenderObservable.add(()=>{
  const dt=Math.min(engine.getDeltaTime(),50)*.001;room.updateDoor(camera.position,dt);
  const up=keys.has("KeyW")||keys.has("ArrowUp"),down=keys.has("KeyS")||keys.has("ArrowDown"),left=keys.has("KeyA")||keys.has("ArrowLeft"),right=keys.has("KeyD")||keys.has("ArrowRight");
  let x=Number(right)-Number(left)+joystick.x,z=Number(up)-Number(down)-joystick.y;
  const len=Math.hypot(x,z);if(len>1){x/=len;z/=len}
  keyGame.update(dt,x,z);
  if(selected)return;
  camera.position.y=1.62;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x));
  const front=new Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y)),side=new Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
  const v=front.scale(z).add(side.scale(x));
  if(v.lengthSquared()>0){const speed=keys.has("ShiftLeft")||keys.has("ShiftRight")?3.6:2.0;camera.cameraDirection.addInPlace(v.scale(dt*speed))}
  near=null;let best=Infinity;
  // Choose the front-facing object closest to the player's view, not a neighboring locker merely because its center is closer.
  for(const machine of machines){
   const v=camera.position.subtract(machine.root.position);v.y=0;const d=v.length();
   if(d>2.05||Vector3.Dot(v,machine.front)<.35)continue;
   const toward=v.scale(-1/Math.max(d,.001));const facing=Vector3.Dot(toward,front);
   if(facing<.35)continue;
   const score=d+(1-facing)*1.5;
   if(score<best){near=machine;best=score}
  }
  $("inspect").hidden=!near||(!coarse&&!locked());

 });
 syncUI();canvas.focus();engine.resize();
 let frames=0,optionalStarted=false,renderFailed=false;
 function startOptional(){
  if(optionalStarted)return;optionalStarted=true;
  if(!safe)installPolyHaven(scene,{mobile}).then(status=>{document.documentElement.dataset.polyhavenWall=status.wall?"loaded":"fallback";document.documentElement.dataset.polyhavenFloor=status.floor?"loaded":"fallback";console.info("Poly Haven surfaces",status)}).catch(console.warn);
  // No physical game is active yet; mobile does not allocate a Havok world.
  if(!mobile)Promise.all([import("@babylonjs/havok"),import("@babylonjs/core")]).then(async ([hk,core])=>{const physics=await hk.default();scene.enablePhysics(new Vector3(0,-9.81,0),new core.HavokPlugin(true,physics))}).catch(e=>console.warn("Optional Havok unavailable",e));
 }
 engine.runRenderLoop(()=>{
  if(renderFailed||document.hidden||document.documentElement.dataset.renderState==="context-lost")return;
  try{
   scene.render();
   if(++frames===1){document.documentElement.dataset.renderState="rendered";$("error").hidden=true}
   if(frames===30)setTimeout(()=>{if(document.documentElement.dataset.renderState!=="context-lost")startOptional()},500);
  }catch(e){renderFailed=true;console.error("Render failure",e);document.documentElement.dataset.renderState="failed";$("error").hidden=false;$("error").textContent="3D 화면을 표시하지 못했습니다. ("+String(e?.message||e).slice(0,160)+")";if(mobile&&!safe)setTimeout(recover,500)}
 });
 window.addEventListener("resize",()=>engine.resize());window.visualViewport?.addEventListener("resize",()=>engine.resize());
 setTimeout(()=>{if(!frames&&!renderFailed&&document.documentElement.dataset.renderState!=="context-lost"){$("error").hidden=false;$("error").textContent="3D 화면을 불러오지 못했습니다. 새로고침해 주세요."}},12000);

}
init().catch(e=>{console.error(e);const url=new URL(location.href);if((matchMedia("(pointer:coarse)").matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent))&&url.searchParams.get("compat")!=="1"){url.searchParams.set("compat","1");location.replace(url.href);return}$("error").hidden=false;$("error").textContent="3D 엔진을 초기화할 수 없습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요. "+e.message});
