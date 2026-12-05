import "./style.css";
import {version} from "../package.json";
import {Engine,Scene,UniversalCamera,Vector3,Color3,Color4,Mesh} from "@babylonjs/core";
import {createFactory} from "./machines.js";
import {createRoom} from "./room.js";
import {installPolyHaven} from "./polyhaven.js";
import {setupGraphics,upgradeMaterials,installCabinetModels} from "./graphics.js";
const $=id=>document.getElementById(id);
$("game-version").textContent=`v${version}`;
async function init(){
 const canvas=$("world");
 const mobile=matchMedia("(pointer:coarse)").matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:!mobile,antialias:true});
 engine.setHardwareScalingLevel(mobile?Math.max(1,Math.min(1.6,devicePixelRatio/2)):1);
 document.documentElement.dataset.renderer=mobile?"mobile-compat":"desktop-pbr";
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();document.documentElement.dataset.renderState="context-lost";$("error").hidden=false;$("error").textContent="그래픽 연결이 끊겼습니다. 화면이 복구되지 않으면 새로고침해 주세요."});
 canvas.addEventListener("webglcontextrestored",()=>{$("error").hidden=true;document.documentElement.dataset.renderState="restored";engine.resize()});
 const scene=new Scene(engine);scene.clearColor=new Color4(.16,.17,.19,1);scene.ambientColor=new Color3(.39,.39,.39);scene.collisionsEnabled=true;
 if(!mobile)setupGraphics(scene);
 const f=createFactory(scene),room=createRoom(scene,f,{mobile});
 const camera=new UniversalCamera("player",new Vector3(0,1.62,-5.5),scene);camera.setTarget(new Vector3(0,1.62,3));camera.minZ=.05;camera.maxZ=45;camera.fov=1.04;camera.speed=.24;camera.inertia=0;camera.angularSensibility=3200;camera.checkCollisions=true;camera.ellipsoid=new Vector3(.24,.72,.24);camera.keysUp=[87,38];camera.keysDown=[83,40];camera.keysLeft=[65,37];camera.keysRight=[68,39];camera.inputs.clear();scene.activeCamera=camera;
 const specs=[
 {name:"열쇠뽑기 01",sign:"KEY BOX",type:"key",x:-3.7,z:5.7,color:"#d88db8"},
 {name:"열쇠뽑기 02",sign:"KEY BOX",type:"key",x:-2.65,z:5.7,color:"#d88db8"},
 {name:"미니뽑기 01",sign:"MINI",type:"mini",x:-4.25,z:-3.8,rot:-Math.PI/2,color:"#a5bde5"},
 {name:"미니뽑기 02",sign:"MINI",type:"mini",x:-4.25,z:-2.9,rot:-Math.PI/2,color:"#c4aadf"},
 {name:"미니뽑기 03",sign:"MINI",type:"mini",x:-4.25,z:-2,rot:-Math.PI/2,color:"#e9adc6"},
 {name:"일반뽑기 01",sign:"PLUSH",type:"normal",x:4.2,z:-3.4,rot:Math.PI/2,color:"#9fcfc8"},
 {name:"일반뽑기 02",sign:"PLUSH",type:"normal",x:4.2,z:-2.3,rot:Math.PI/2,color:"#e5b3ce"},
 {name:"일반뽑기 03",sign:"PLUSH",type:"normal",x:4.2,z:-1.2,rot:Math.PI/2,color:"#d4b8e8"},
 {name:"일반뽑기 04",sign:"PLUSH",type:"normal",x:4.2,z:-.1,rot:Math.PI/2,color:"#a8cae6"}
 ];const machines=specs.map(f.machine);f.lockers(-1.45,5.7);machines.push(f.kuji({name:"쿠지 경품 코너",type:"kuji",x:2.4,z:5.7,color:"#bda8d6"}));
 if(!mobile){upgradeMaterials(scene);await installCabinetModels(scene,machines);room.addShadows()}
 else{
  // Consolidate purely decorative prize meshes. Keep cabinet collisions, labels and doors intact.
  const groups=new Map();
  for(const mesh of scene.meshes){if(mesh.checkCollisions||!mesh.material||mesh.material.alpha<.99||!["plush","ear","eye","plush nose","plush cheek","lattice","eraser","number plate"].includes(mesh.name))continue;
   const key=mesh.parent?.uniqueId+":"+mesh.material.uniqueId;const group=groups.get(key)||[];group.push(mesh);groups.set(key,group);}
  for(const group of groups.values())if(group.length>1){try{for(const mesh of group)mesh.computeWorldMatrix(true);const merged=Mesh.MergeMeshes(group,true,true);if(merged){merged.name="static prize batch";merged.checkCollisions=false;merged.isPickable=false;}}catch(e){console.warn("Prize batch skipped",e)}}
 }
 let selected=null,near=null,saved=null,drag=null,lockFailed=false;
 const held=new Set(),keys=new Set(),coarse=mobile;
 const locked=()=>document.pointerLockElement===canvas;
 const active=()=>!selected;
 const pitch=1.553;
 function rotate(dx,dy){camera.rotation.y+=dx*.0026;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x+dy*.0026));camera.rotation.z=0}
 function stop(){held.clear();keys.clear();camera.cameraDirection.setAll(0);camera.cameraRotation.setAll(0)}
 function syncUI(){
  document.body.classList.toggle("fps-locked",locked());
  $("controls").hidden=!coarse||!!selected;
  $("inspect").hidden=!coarse||!near||!!selected;
  $("exit").hidden=!selected||!coarse;
 }
 function requestLock(){if(coarse||selected||locked())return;try{const p=canvas.requestPointerLock();if(p&&typeof p.catch==="function")p.catch(()=>{lockFailed=true})}catch(e){lockFailed=true}}
 document.addEventListener("pointerlockchange",()=>{if(!locked())stop();else lockFailed=false;syncUI()});
 document.addEventListener("pointerlockerror",()=>{lockFailed=true});
 document.addEventListener("mousemove",e=>{if(locked()&&!selected)rotate(e.movementX,e.movementY)});
 function interact(){
  if(selected){leave();return}if(!near)return;
  selected=near;saved={position:camera.position.clone(),rotation:camera.rotation.clone()};stop();if(locked())document.exitPointerLock();
  camera.position.copyFrom(selected.root.position.add(selected.front.scale(1.40)));camera.position.y=selected.type==="mini"?1.30:1.55;camera.setTarget(selected.root.position.add(new Vector3(0,selected.height*.67,0)));syncUI();
 }
 function leave(){if(!selected)return;selected=null;camera.position.copyFrom(saved.position);camera.rotation.copyFrom(saved.rotation);stop();syncUI();canvas.focus()}
 $("inspect").onclick=interact;$("exit").onclick=leave;
 const movement=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","ShiftLeft","ShiftRight"]);
 window.addEventListener("keydown",e=>{
  if(e.code==="Escape"&&selected){leave();return}
  if(e.code==="KeyE"&&!e.repeat){e.preventDefault();interact();return}
  if(active()&&movement.has(e.code)){e.preventDefault();keys.add(e.code)}
 });
 window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",stop);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
 for(const btn of document.querySelectorAll("[data-dir]")){const d=btn.dataset.dir;btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);held.add(d)};for(const evt of ["pointerup","pointercancel","lostpointercapture"])btn.addEventListener(evt,()=>held.delete(d))}
 canvas.addEventListener("pointerdown",e=>{
  if(selected){if(!coarse&&e.button===2)leave();return}
  if(!coarse&&!locked()&&!lockFailed){canvas.focus();requestLock();return}
  if(e.pointerType==="touch"||lockFailed){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
 });
 canvas.addEventListener("contextmenu",e=>e.preventDefault());
 canvas.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId||selected)return;rotate((e.clientX-drag.x)*1.45,(e.clientY-drag.y)*1.45);drag.x=e.clientX;drag.y=e.clientY});
 for(const evt of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(evt,e=>{if(drag?.id===e.pointerId)drag=null});
 scene.onBeforeRenderObservable.add(()=>{
  const dt=Math.min(engine.getDeltaTime(),50)*.001;room.updateDoor(camera.position,dt);
  if(selected)return;
  camera.position.y=1.62;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x));
  const up=held.has("up")||keys.has("KeyW")||keys.has("ArrowUp"),down=held.has("down")||keys.has("KeyS")||keys.has("ArrowDown"),left=held.has("left")||keys.has("KeyA")||keys.has("ArrowLeft"),right=held.has("right")||keys.has("KeyD")||keys.has("ArrowRight");
  const front=new Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y)),side=new Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
  const v=front.scale(Number(up)-Number(down)).add(side.scale(Number(right)-Number(left)));
  if(v.lengthSquared()>0){const speed=keys.has("ShiftLeft")||keys.has("ShiftRight")?3.6:2.0;camera.cameraDirection.addInPlace(v.normalize().scale(dt*speed))}
  near=null;let dist=2.05;for(const m of machines){const v=camera.position.subtract(m.root.position);v.y=0;const d=v.length();if(d<dist&&Vector3.Dot(v,m.front)>.35){near=m;dist=d}}
  if(coarse)$("inspect").hidden=!near;
 });
 syncUI();canvas.focus();engine.resize();
 let frames=0,optionalStarted=false,renderFailed=false;
 function startOptional(){
  if(optionalStarted)return;optionalStarted=true;
  installPolyHaven(scene,{mobile}).then(status=>{document.documentElement.dataset.polyhavenWall=status.wall?"loaded":"fallback";document.documentElement.dataset.polyhavenFloor=status.floor?"loaded":"fallback";console.info("Poly Haven surfaces",status)}).catch(console.warn);
  // No physical game is active yet; mobile does not allocate a Havok world.
  if(!mobile)Promise.all([import("@babylonjs/havok"),import("@babylonjs/core")]).then(async ([hk,core])=>{const physics=await hk.default();scene.enablePhysics(new Vector3(0,-9.81,0),new core.HavokPlugin(true,physics))}).catch(e=>console.warn("Optional Havok unavailable",e));
 }
 engine.runRenderLoop(()=>{
  if(renderFailed||document.documentElement.dataset.renderState==="context-lost")return;
  try{
   scene.render();
   if(++frames===1){document.documentElement.dataset.renderState="rendered";$("error").hidden=true}
   if(frames===8)setTimeout(startOptional,0);
  }catch(e){renderFailed=true;console.error("Render failure",e);document.documentElement.dataset.renderState="failed";$("error").hidden=false;$("error").textContent="3D 화면을 표시하지 못했습니다. 새로고침해 주세요. ("+String(e?.message||e).slice(0,160)+")"}
 });
 window.addEventListener("resize",()=>engine.resize());window.visualViewport?.addEventListener("resize",()=>engine.resize());
 setTimeout(()=>{if(!frames&&!renderFailed&&document.documentElement.dataset.renderState!=="context-lost"){$("error").hidden=false;$("error").textContent="3D 화면을 불러오지 못했습니다. 새로고침해 주세요."}},12000);

}
init().catch(e=>{console.error(e);$("error").hidden=false;$("error").textContent="3D 엔진을 초기화할 수 없습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요. "+e.message});
