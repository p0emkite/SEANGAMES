import {SceneLoader,TransformNode,Vector3} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import {fitPlush} from "./prize-fit.js";
const base=import.meta.env.BASE_URL;
// All locker prizes use a single imported asset; clones share mesh buffers and material/texture,
// but are independent meshes so reward layer masks and individual visibility remain correct.
export async function installLockerPrizes(scene,cells){
 let container;
 try{
  container=await SceneLoader.LoadAssetContainerAsync(base+"models/","shisa-plush.glb",scene);
  if(!container.meshes.some(m=>m.getTotalVertices()>0))throw Error("Empty plush asset");
 }catch(error){console.warn("Shisa GLB unavailable; keeping existing locker prizes",error);return 0}
 let replaced=0;
 for(const cell of cells){
  const original=cell.prize.getChildMeshes(),wrapper=new TransformNode("shisa prize model "+cell.number,scene);
  wrapper.parent=cell.prize;
  try{
   const result=container.instantiateModelsToScene(name=>"Shisa "+cell.number+" "+name,false,{doNotInstantiate:true});
   for(const root of result.rootNodes)root.parent=wrapper;
   // This supplied GLB has a +Z face, while locker doors face -Z.
   wrapper.rotation.y=Math.PI;
   cell.prize.computeWorldMatrix(true);wrapper.computeWorldMatrix(true);
   const meshes=wrapper.getChildMeshes().filter(m=>m.getTotalVertices()>0);
   if(!meshes.length)throw Error("No visible plush mesh");
   // Compute model extents in prize-local coordinates, so the pivot sits at its center.
   const inverse=cell.prize.getWorldMatrix().clone().invert();
   const min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
   for(const mesh of meshes){mesh.computeWorldMatrix(true);for(const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld){const q=Vector3.TransformCoordinates(corner,inverse);min.minimizeInPlace(q);max.maximizeInPlace(q)}}
   const fit=fitPlush(min.asArray(),max.asArray(),cell.prizeWidth,cell.prizeHeight);
   wrapper.scaling.setAll(fit.scale);wrapper.position.set(...fit.offset);
   cell.prize.position.y=cell.viewCenter.y-cell.prize.parent.position.y-cell.prizeHeight/2+.016+fit.height/2;
   cell.prize.position.z=.015;
   for(const mesh of meshes){mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=true}
   for(const mesh of original)mesh.dispose(false,false);
   cell.rewardName="시사 인형";replaced++;
  }catch(error){wrapper.dispose(false,false);console.warn("Locker "+cell.number+" prize replacement failed",error)}
 }
 return replaced;
}
