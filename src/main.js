import "./style.css";
import {Engine,Scene,UniversalCamera,Vector3,Color3,Color4,HemisphericLight,DirectionalLight,MeshBuilder,TransformNode,DynamicTexture,StandardMaterial,HavokPlugin} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import {createFactory} from "./machines.js";
import {createRoom} from "./room.js";
const $=id=>document.getElementById(id);
async function init(){
 const canvas=$("world"),engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});
 const scene=new Scene(engine);scene.clearColor=new Color4(.84,.77,.85,1);scene.ambientColor=new Color3(.8,.8,.8);scene.collisionsEnabled=true;
 const f=createFactory(scene),room=createRoom(scene,f);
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
 room.addShadows();
 let entered=false,selected=null,near=null,saved=null,drag=null,lockFailed=false;
 const held=new Set(),keys=new Set(),coarse=matchMedia("(pointer:coarse)").matches;
 const locked=()=>document.pointerLockElement===canvas;
 const active=()=>entered&&!selected&&(coarse||locked()||lockFailed);
 const pitch=1.553;
 function rotate(dx,dy){camera.rotation.y+=dx*.0026;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x+dy*.0026));camera.rotation.z=0}
 function stop(){held.clear();keys.clear();camera.cameraDirection.setAll(0);camera.cameraRotation.setAll(0)}
 function syncUI(){
  const playing=active();document.body.classList.toggle("fps-locked",locked());
  $("resume").hidden=!entered||!!selected||coarse||locked()||lockFailed;
  $("settings").hidden=locked();
  $("cross").hidden=!playing;
  $("controls").hidden=!coarse||!playing;
  $("hint").textContent=selected?"E / Esc · 매장으로 돌아가기":locked()?"WASD 이동 · Shift 달리기 · E 기기 확인 · Esc 커서 복귀":lockFailed?"WASD 이동 · 마우스 드래그 · E 기기 확인":"화면 클릭 · 시점 조작 시작";
  $("status").textContent=selected?"기기 확인 중":playing?"매장 탐색 중":entered?"일시정지":"공간 준비 완료";
 }
 function requestLock(){if(coarse||selected||!entered||locked())return;try{const p=canvas.requestPointerLock();if(p&&typeof p.catch==="function")p.catch(()=>{lockFailed=true;syncUI()})}catch(e){lockFailed=true;syncUI()}}
 document.addEventListener("pointerlockchange",()=>{if(!locked())stop();else lockFailed=false;syncUI()});
 document.addEventListener("pointerlockerror",()=>{lockFailed=true;syncUI()});
 document.addEventListener("mousemove",e=>{if(locked()&&entered&&!selected)rotate(e.movementX,e.movementY)});
 function updateQuality(){const q=Number($("quality").value);engine.setHardwareScalingLevel(q);room.shadow.getShadowMap().refreshRate=q>=1.8?0:1;room.shadow.getLight().shadowEnabled=q<1.8}
 if(coarse)$("quality").value="1.8";updateQuality();$("quality").onchange=updateQuality;
 function enter(){entered=true;$("intro").hidden=true;canvas.focus();syncUI();requestLock()}
 $("start").onclick=enter;$("resume").onclick=()=>{lockFailed=false;canvas.focus();requestLock()};
 function interact(){if(!entered)return;if(selected){leave();return}if(!near)return;
  selected=near;saved={position:camera.position.clone(),rotation:camera.rotation.clone()};stop();if(locked())document.exitPointerLock();
  camera.position.copyFrom(selected.root.position.add(selected.front.scale(1.40)));camera.position.y=selected.type==="mini"?1.30:1.55;camera.setTarget(selected.root.position.add(new Vector3(0,selected.height*.67,0)));
  $("interact").hidden=true;$("exit").hidden=false;$("machineInfo").hidden=false;$("machineInfo").textContent=selected.name+" · 기기 외관 확인 모드 / 실제 뽑기 기능은 개발 예정";syncUI();
 }
 function leave(){if(!selected)return;selected=null;camera.position.copyFrom(saved.position);camera.rotation.copyFrom(saved.rotation);stop();$("exit").hidden=true;$("machineInfo").hidden=true;syncUI();canvas.focus()}
 $("interact").onclick=interact;$("exit").onclick=leave;
 const movement=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","ShiftLeft","ShiftRight"]);
 window.addEventListener("keydown",e=>{if(e.code==="Escape"&&selected){leave();return}if(!entered||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||""))return;
  if(e.code==="KeyE"&&!e.repeat&&(active()||selected)){e.preventDefault();interact();return}
  if(active()&&movement.has(e.code)){e.preventDefault();keys.add(e.code)}
 });
 window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",stop);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
 for(const b of document.querySelectorAll("[data-dir]")){const d=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(d)};for(const evt of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(evt,()=>held.delete(d))}
 canvas.addEventListener("pointerdown",e=>{if(!entered||selected)return;if(!coarse&&!locked()&&!lockFailed){requestLock();return}if(e.pointerType==="touch"||lockFailed){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}});
 canvas.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId||selected)return;rotate((e.clientX-drag.x)*1.45,(e.clientY-drag.y)*1.45);drag.x=e.clientX;drag.y=e.clientY});
 for(const evt of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(evt,e=>{if(drag?.id===e.pointerId)drag=null});
 scene.onBeforeRenderObservable.add(()=>{
  if(!entered||selected)return;
  camera.position.y=1.62;camera.rotation.x=Math.max(-pitch,Math.min(pitch,camera.rotation.x));
  if(active()){
   const up=held.has("up")||keys.has("KeyW")||keys.has("ArrowUp"),down=held.has("down")||keys.has("KeyS")||keys.has("ArrowDown"),left=held.has("left")||keys.has("KeyA")||keys.has("ArrowLeft"),right=held.has("right")||keys.has("KeyD")||keys.has("ArrowRight");
   const front=new Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y)),side=new Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));
   const v=front.scale(Number(up)-Number(down)).add(side.scale(Number(right)-Number(left)));
   if(v.lengthSquared()>0){const speed=keys.has("ShiftLeft")||keys.has("ShiftRight")?3.6:2.0;camera.cameraDirection.addInPlace(v.normalize().scale(Math.min(engine.getDeltaTime(),50)*.001*speed))}
  }
  near=null;let dist=2.05;for(const m of machines){const v=camera.position.subtract(m.root.position);v.y=0;const d=v.length();if(d<dist&&Vector3.Dot(v,m.front)>.35){near=m;dist=d}}
  $("interact").hidden=!near||!active();$("interact").textContent=near?near.name+" 확인 (E)":"기기 확인 (E)";
 });
 syncUI();
 let frame=0;scene.onAfterRenderObservable.add(()=>{if(++frame%30===0)$("fps").textContent=Math.round(engine.getFps())+" FPS"});
 engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
 $("status").textContent="공간 준비 완료";
 // Physics is optional at this stage. The walking collision system is independent.
 try{const hk=await HavokPhysics();scene.enablePhysics(new Vector3(0,-9.81,0),new HavokPlugin(true,hk));console.info("Havok initialized")}catch(e){console.warn("Havok unavailable; exploration remains enabled",e)}
}
init().catch(e=>{console.error(e);$("error").hidden=false;$("error").textContent="3D 엔진을 초기화할 수 없습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요. "+e.message;$("intro").hidden=true});
