import "./style.css";
import {Engine,Scene,UniversalCamera,Vector3,Color3,Color4,HemisphericLight,DirectionalLight,MeshBuilder,TransformNode,DynamicTexture,StandardMaterial,HavokPlugin} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import {createFactory} from "./machines.js";
const $=id=>document.getElementById(id);
async function init(){
 const canvas=$("world"),engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});
 const scene=new Scene(engine);scene.clearColor=new Color4(.84,.77,.85,1);scene.ambientColor=new Color3(.55,.5,.57);scene.collisionsEnabled=true;
 const f=createFactory(scene),root=new TransformNode("store",scene);
 const wall=f.material("wall","#f5eaf3"),trim=f.material("baseboard","#d0bdcf"),ceiling=f.material("ceiling","#ece7ec"),light=f.material("light","#fff7fa",1,1);
 const floor=MeshBuilder.CreateGround("tile floor",{width:10,height:14},scene);
 const tex=new DynamicTexture("tile",{width:512,height:512},scene,false);const ctx=tex.getContext();ctx.fillStyle="#e8e2e5";ctx.fillRect(0,0,512,512);ctx.strokeStyle="#c7bfc7";ctx.lineWidth=3;ctx.strokeRect(1,1,510,510);ctx.fillStyle="#f8f4f6";ctx.fillRect(8,8,496,496);tex.update();tex.uScale=16;tex.vScale=22;const fm=new StandardMaterial("porcelain",scene);fm.diffuseTexture=tex;fm.specularColor=new Color3(.35,.35,.35);floor.material=fm;floor.checkCollisions=true;
 f.box(root,"rear wall",10,3,.16,0,1.5,7,wall,true);f.box(root,"front wall",10,3,.16,0,1.5,-7,wall,true);for(const x of [-5,5]){f.box(root,"side wall",.16,3,14,x,1.5,0,wall,true);f.box(root,"skirting",.11,.14,13.8,x*.98,.07,0,trim)}
 f.box(root,"ceiling",10,.10,14,0,3.05,0,ceiling);
 for(const z of [-5,-2,1,4,6])for(const x of [-2.6,2.6])f.box(root,"ceiling panel",1.55,.025,.38,x,2.96,z,light);
 f.label(root,"SEAN GAMES",3.5,.42,0,2.54,6.90,"#f5eaf3","#b46b9c");
 f.label(root,"WELCOME / ENTRANCE",2.4,.30,0,2.2,-6.90,"#f5eaf3","#94778f").rotation.y=Math.PI;
 const hemi=new HemisphericLight("room fill",new Vector3(0,1,0),scene);hemi.intensity=.9;hemi.groundColor=new Color3(.65,.55,.64);
 const dir=new DirectionalLight("ceiling bounce",new Vector3(-.4,-1,.6),scene);dir.intensity=.65;
 const camera=new UniversalCamera("player",new Vector3(0,1.62,-5.5),scene);camera.setTarget(new Vector3(0,1.62,3));camera.minZ=.05;camera.maxZ=45;camera.fov=1.04;camera.speed=.24;camera.inertia=.20;camera.angularSensibility=3200;camera.checkCollisions=true;camera.ellipsoid=new Vector3(.24,.72,.24);camera.keysUp=[87,38];camera.keysDown=[83,40];camera.keysLeft=[65,37];camera.keysRight=[68,39];camera.inputs.removeByType("FreeCameraTouchInput");scene.activeCamera=camera;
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
 let entered=false,selected=null,near=null,saved=null;const held=new Set();const coarse=matchMedia("(pointer:coarse)").matches;
 function updateQuality(){engine.setHardwareScalingLevel(Number($("quality").value))}if(coarse)$("quality").value="1.8";updateQuality();$("quality").onchange=updateQuality;
 function enter(){entered=true;$("intro").hidden=true;$("controls").hidden=!coarse;camera.attachControl(canvas,true);canvas.focus();$("status").textContent="매장 탐색 중"}$("start").onclick=enter;
 function interact(){if(!entered)return;if(selected){leave();return}if(!near)return;selected=near;saved={position:camera.position.clone(),rotation:camera.rotation.clone()};camera.detachControl();held.clear();camera.cameraDirection.setAll(0);camera.cameraRotation.setAll(0);camera.position.copyFrom(selected.root.position.add(selected.front.scale(1.40)));camera.position.y=selected.type==="mini"?1.30:1.55;camera.setTarget(selected.root.position.add(new Vector3(0,selected.height*.67,0)));$("interact").hidden=true;$("exit").hidden=false;$("controls").hidden=true;$("machineInfo").hidden=false;$("machineInfo").textContent=selected.name+" · 기기 외관 확인 모드 / 실제 뽑기 기능은 개발 예정";$("status").textContent="기기 확인 중"}
 function leave(){if(!selected)return;selected=null;camera.position.copyFrom(saved.position);camera.rotation.copyFrom(saved.rotation);camera.cameraDirection.setAll(0);camera.cameraRotation.setAll(0);camera.attachControl(canvas,true);canvas.focus();$("exit").hidden=true;$("machineInfo").hidden=true;$("controls").hidden=!coarse;$("status").textContent="매장 탐색 중"}
 $("interact").onclick=interact;$("exit").onclick=leave;
 window.addEventListener("keydown",e=>{if(e.code==="KeyE"&&!e.repeat)interact();if(e.code==="Escape")leave()});
 for(const b of document.querySelectorAll("[data-dir]")){const d=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(d)};for(const evt of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(evt,()=>held.delete(d))}
 window.addEventListener("blur",()=>held.clear());
 // Touch drag controls view; on desktop Babylon's mouse input handles dragging.
 let drag=null;canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&entered&&!selected){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}});canvas.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId||selected)return;camera.rotation.y+=(e.clientX-drag.x)*.004;camera.rotation.x=Math.max(-1.05,Math.min(1.05,camera.rotation.x+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY});for(const evt of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(evt,e=>{if(drag?.id===e.pointerId)drag=null});
 scene.onBeforeRenderObservable.add(()=>{if(!entered||selected)return;camera.position.y=1.62;camera.rotation.x=Math.max(-1.15,Math.min(1.15,camera.rotation.x));
 if(held.size){const forward=new Vector3(Math.sin(camera.rotation.y),0,Math.cos(camera.rotation.y)),right=new Vector3(Math.cos(camera.rotation.y),0,-Math.sin(camera.rotation.y));const v=forward.scale(Number(held.has("up"))-Number(held.has("down"))).add(right.scale(Number(held.has("right"))-Number(held.has("left"))));if(v.lengthSquared()>0)camera.cameraDirection.addInPlace(v.normalize().scale(Math.min(engine.getDeltaTime(),45)*.002))}
 near=null;let dist=2.05;for(const m of machines){const v=camera.position.subtract(m.root.position);v.y=0;const d=v.length();if(d<dist&&Vector3.Dot(v,m.front)>.35){near=m;dist=d}}$("interact").hidden=!near;$("interact").textContent=near?near.name+" 확인 (E)":"기기 확인 (E)"});
 engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
 $("status").textContent="공간 준비 완료";
 // Physics is optional at this stage. The walking collision system is independent.
 try{const hk=await HavokPhysics();scene.enablePhysics(new Vector3(0,-9.81,0),new HavokPlugin(true,hk));console.info("Havok initialized")}catch(e){console.warn("Havok unavailable; exploration remains enabled",e)}
}
init().catch(e=>{console.error(e);$("error").hidden=false;$("error").textContent="3D 엔진을 초기화할 수 없습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요. "+e.message;$("intro").hidden=true});
