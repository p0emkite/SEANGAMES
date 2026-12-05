import {Texture,Color3,PBRMaterial,StandardMaterial} from "@babylonjs/core";
const base=import.meta.env.BASE_URL+"textures/polyhaven/";
function load(scene,path,gamma,mobile=false){
 return new Promise((resolve,reject)=>{
  let tex;const timer=setTimeout(()=>{tex?.dispose();reject(Error("Texture timeout: "+path))},20000);
  tex=new Texture(base+path,scene,mobile,true,mobile?Texture.BILINEAR_SAMPLINGMODE:Texture.TRILINEAR_SAMPLINGMODE,()=>{clearTimeout(timer);resolve(tex)},(message)=>{clearTimeout(timer);tex?.dispose();reject(Error(message||path))});
  tex.gammaSpace=gamma;tex.anisotropicFilteringLevel=mobile?1:16;tex.wrapU=Texture.WRAP_ADDRESSMODE;tex.wrapV=Texture.WRAP_ADDRESSMODE;
 });
}
function setMaps(material,maps,u,v,isFloor){
 const [a,n,r]=maps.map(t=>t.clone());
 for(const t of [a,n,r]){t.uScale=u;t.vScale=v;t.anisotropicFilteringLevel=16}
 material.albedoTexture=a;material.albedoColor=new Color3(.98,.98,.98);
 material.bumpTexture=n;n.level=isFloor?.48:.28;
 material.invertNormalMapX=false;material.invertNormalMapY=true;
 material.metallicTexture=r;material.metallic=0;material.roughness=1;
 material.useRoughnessFromMetallicTextureAlpha=false;
 material.useRoughnessFromMetallicTextureGreen=true;
 material.useMetallnessFromMetallicTextureBlue=true;
 material.useAmbientOcclusionFromMetallicTextureRed=false;
 material.emissiveTexture=null;
 material.emissiveColor=isFloor?Color3.Black():new Color3(.16,.16,.16);
 if(isFloor){material.clearCoat.isEnabled=true;material.clearCoat.intensity=.20;material.clearCoat.roughness=.34}
 else{material.clearCoat.isEnabled=false;material.environmentIntensity=1.08}
}
export async function installPolyHaven(scene,{mobile=false}={}){
 const status={wall:false,floor:false};let manifest;
 try{const response=await fetch(base+"manifest.json",{cache:"no-cache",signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});if(!response.ok)throw Error("No local texture manifest");manifest=await response.json()}catch(e){console.warn("Poly Haven local maps unavailable",e);return status}
 const apply=async key=>{
  const entry=manifest.assets?.[key];if(!entry)return;
  if(mobile){
   // Mobile path deliberately avoids concurrent normal/ORM uploads and HDR/PBR shaders.
   if(!entry.mobileAlbedo)return;
   let source;
   try{
    source=await load(scene,entry.mobileAlbedo,true,true);
    const widths={"rear silk wall":[10,3],"side silk wall":[14,3],"entrance side wall":[3.2,3],"entrance lintel":[3.6,.5]};
    const cache=new Map();
    for(const mesh of scene.meshes){
     const size=key==="floor"?(mesh.name==="marble floor"?[10,14]:null):widths[mesh.name];
     if(!size||!(mesh.material instanceof StandardMaterial))continue;
     const scale=key==="floor"?3:2,id=key+":"+size.join("x");
     let mat=cache.get(id);
     if(!mat){
      mat=new StandardMaterial("Mobile Poly Haven "+id,scene);const tex=source.clone();
      tex.uScale=size[0]/scale;tex.vScale=size[1]/scale;tex.anisotropicFilteringLevel=1;
      mat.diffuseTexture=tex;mat.diffuseColor=Color3.White();mat.bumpTexture=null;mat.emissiveTexture=null;
      mat.emissiveColor=key==="floor"?new Color3(.05,.05,.05):new Color3(.13,.13,.13);
      mat.specularColor=key==="floor"?new Color3(.23,.23,.23):new Color3(.035,.035,.035);
      mat.specularPower=key==="floor"?96:48;cache.set(id,mat);
     }
     mesh.material=mat;
    }
    status[key]=cache.size>0;
   }catch(e){console.warn("Mobile Poly Haven "+key+" unavailable",e)}
   finally{source?.dispose()}
   return;
  }
  const results=await Promise.allSettled([load(scene,entry.albedo,true),load(scene,entry.normal,false),load(scene,entry.orm,false)]);
  const maps=results.filter(x=>x.status==="fulfilled").map(x=>x.value);
  if(maps.length!==3){maps.forEach(x=>x.dispose());console.warn("Poly Haven "+key+" incomplete; retaining existing material");return}
  try{
   if(key==="floor"){
    const mesh=scene.getMeshByName("marble floor");
    if(!(mesh?.material instanceof PBRMaterial))throw Error("Floor PBR not found");
    setMaps(mesh.material,maps,10/3,14/3,true);
   }else{
    const widths={"rear silk wall":[10,3],"side silk wall":[14,3],"entrance side wall":[3.2,3],"entrance lintel":[3.6,.5]};
    for(const mesh of scene.meshes){
     const size=widths[mesh.name];if(!size||!(mesh.material instanceof PBRMaterial))continue;
     const material=mesh.material.clone("Poly Haven stucco "+mesh.uniqueId);
     setMaps(material,maps,size[0]/2,size[1]/2,false);mesh.material=material;
    }
   }
   status[key]=true;console.info("Poly Haven applied:",entry.source);
  }catch(e){console.warn("Poly Haven "+key+" apply failed",e)}
 };
 if(mobile){await apply("wall");await apply("floor")}else await Promise.all([apply("wall"),apply("floor")]);
 return status;
}
