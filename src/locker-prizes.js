import {SceneLoader,TransformNode,Vector3} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import {fitPlush} from "./prize-fit.js";
import {validateGLB} from "./glb-validation.js";
import {readPrizes,savePrize} from "./prize-store.js";
const base=import.meta.env.BASE_URL;
// Prepare the new model without touching the existing prize, then commit atomically.
function prepare(scene,cell,container,name,autoScale=false){
 const wrapper=new TransformNode("prize model "+cell.number,scene);wrapper.parent=cell.prize;wrapper.setEnabled(false);
 try{
  const result=container.instantiateModelsToScene(n=>"Prize "+cell.number+" "+n,false,{doNotInstantiate:true});
  for(const root of result.rootNodes)root.parent=wrapper;
  for(const animation of result.animationGroups||[])animation.stop();
  wrapper.rotation.y=Math.PI;
  cell.prize.computeWorldMatrix(true);wrapper.computeWorldMatrix(true);
  const meshes=wrapper.getChildMeshes().filter(m=>m.getTotalVertices()>0);
  if(!meshes.length)throw Error("3D 메시가 없습니다.");
  const inv=cell.prize.getWorldMatrix().clone().invert(),min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
  for(const mesh of meshes){mesh.computeWorldMatrix(true);for(const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld){const q=Vector3.TransformCoordinates(corner,inv);min.minimizeInPlace(q);max.maximizeInPlace(q)}mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=true}
  const fit=fitPlush(min.asArray(),max.asArray(),cell.prizeWidth,cell.prizeHeight,autoScale);
  wrapper.scaling.setAll(fit.scale);wrapper.position.set(...fit.offset);
  return {wrapper,fit,name,container,animations:result.animationGroups||[],skeletons:result.skeletons||[]};
 }catch(e){wrapper.dispose(false,false);throw e}
}
function commit(cell,prepared,owned=false){
 const {wrapper,fit,name}=prepared,old=cell.prizeAsset;
 for(const node of cell.prize.getChildren())if(node!==wrapper)node.dispose(false,false);
 if(old){for(const a of old.animations)a.dispose();for(const s of old.skeletons)s.dispose();if(old.owned)old.container.dispose()}
 cell.prize.position.y=cell.viewCenter.y-cell.prize.parent.position.y-cell.prizeHeight/2+.016+fit.height/2;
 cell.prize.position.z=.015;cell.prizeAsset={...prepared,owned};cell.rewardName=name;wrapper.setEnabled(true);
}
async function loadLocal(scene,record){
 validateGLB(record.buffer);
 const url=URL.createObjectURL(new Blob([record.buffer],{type:"model/gltf-binary"}));
 try{return await SceneLoader.LoadAssetContainerAsync("",url,scene,undefined,".glb")}finally{URL.revokeObjectURL(url)}
}
export async function installLockerPrizes(scene,cells){
 let stored=[];try{stored=await readPrizes()}catch(e){console.warn("Local prize storage unavailable",e)}
 const byNumber=new Map(stored.map(r=>[r.number,r]));let container;
 if(cells.some(c=>!byNumber.has(c.number)))try{container=await SceneLoader.LoadAssetContainerAsync(base+"models/","shisa-plush.glb",scene)}catch(e){console.warn("Default Shisa asset unavailable",e)}
 for(const cell of cells){
  const record=byNumber.get(cell.number);let local;
  if(record)try{local=await loadLocal(scene,record);commit(cell,prepare(scene,cell,local,record.name,true),true);continue}catch(e){local?.dispose();console.warn("Saved prize failed",cell.number,e)}
  if(container)try{commit(cell,prepare(scene,cell,container,"시사 인형"))}catch(e){console.warn("Default prize failed",cell.number,e)}
 }
}
export async function replaceLockerPrize(scene,cell,file){
 if(!cell||cell.open||cell.taken)throw Error("이미 열린 사물함은 새로고침 후 변경해 주세요.");
 if(!file||!/\.glb$/i.test(file.name)||file.size>20*1024*1024)throw Error("20MB 이하의 .glb 파일을 선택해 주세요.");
 const buffer=await file.arrayBuffer();validateGLB(buffer);
 const record={number:cell.number,name:file.name.replace(/\.glb$/i,""),buffer};
 let container,prepared;
 try{
  container=await loadLocal(scene,record);prepared=prepare(scene,cell,container,record.name,true);
  await savePrize(record);commit(cell,prepared,true);return record.name;
 }catch(e){prepared?.wrapper.dispose(false,false);container?.dispose();throw e}
}
