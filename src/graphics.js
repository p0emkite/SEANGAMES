import {PBRMaterial,StandardMaterial,Color3,HDRCubeTexture,SceneLoader,ImageProcessingConfiguration} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
const base=import.meta.env.BASE_URL;
export function setupGraphics(scene){
 scene.imageProcessingConfiguration.toneMappingEnabled=true;
 scene.imageProcessingConfiguration.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
 scene.imageProcessingConfiguration.exposure=1.13;
 scene.imageProcessingConfiguration.contrast=1.03;
 scene.environmentIntensity=.83;
 try{scene.environmentTexture=new HDRCubeTexture(base+"environments/arcade.hdr",scene,128,false,true,false,true)}catch(e){console.warn("Local HDR environment unavailable",e)}
}
export function upgradeMaterials(scene){
 const converted=new Map();
 for(const mesh of scene.meshes){
  const old=mesh.material;if(!(old instanceof StandardMaterial)||(old.name.startsWith("sign:")||old.name==="landing indicator"))continue;
  if(converted.has(old)){mesh.material=converted.get(old);continue}
  const n=old.name.toLowerCase(),p=new PBRMaterial(old.name+" PBR",scene);
  p.albedoColor=old.diffuseColor.toLinearSpace();p.albedoTexture=old.diffuseTexture;p.bumpTexture=old.bumpTexture;
  p.metallic=0;p.roughness=.55;p.alpha=old.alpha;p.backFaceCulling=old.backFaceCulling;
  p.emissiveColor=old.emissiveColor.toLinearSpace();p.emissiveTexture=old.emissiveTexture;
  p.directIntensity=1.0;p.environmentIntensity=.92;
  if(/metal|aluminum|galvanized|duct seams|graphite steel|utility pipes/.test(n)){p.metallic=.83;p.roughness=.37}
  if(/cabinet|locker|counter|cage|ivory/.test(n)){p.metallic=.06;p.roughness=.34;p.clearCoat.isEnabled=true;p.clearCoat.intensity=.30;p.clearCoat.roughness=.28}
  if(/toy|blush/.test(n)){p.roughness=.88;p.metallic=0}
  if(/glass|glazing/.test(n)){p.roughness=.10;p.metallic=0;p.indexOfRefraction=1.46;p.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;p.useRadianceOverAlpha=true;p.useSpecularOverAlpha=true;p.backFaceCulling=false}
  if(n.includes("marble")){p.roughness=.29;p.metallic=0;p.clearCoat.isEnabled=true;p.clearCoat.intensity=.26;p.clearCoat.roughness=.31}
  if(n.includes("silk")){p.albedoColor=new Color3(.98,.98,.98);p.roughness=.91;p.emissiveColor=new Color3(.18,.18,.18);p.environmentIntensity=1.08}
  if(/ceiling|soffit/.test(n))p.roughness=.84;
  if(n.includes("led")||n.includes("lens")){p.emissiveColor=old.emissiveColor.scale(.95);p.roughness=.42}
  converted.set(old,p);mesh.material=p;
 }
 // PBR uses the local prefiltered environment instead of the legacy planar floor mirror.
 for(const [old] of converted)if(old.name==="polished white marble"&&old.reflectionTexture){old.reflectionTexture.dispose();old.reflectionTexture=null}
}
export async function installCabinetModels(scene,machines){
 const keys=machines.filter(m=>m.type==="key"&&!m.compact);if(!keys.length)return;
 let container;
 try{
  container=await SceneLoader.LoadAssetContainerAsync(base+"models/","key-cabinet.glb",scene);
  if(!container.meshes.some(m=>m.getTotalVertices()>0))throw Error("empty cabinet model");
  for(const cabinet of keys){
   const existing=cabinet.root.getChildMeshes();
   const instance=container.instantiateModelsToScene(name=>"GLB "+name,false,{doNotInstantiate:true});
   // Babylon's glTF conversion mirrors the source X axis in a left-handed scene;
   // authored front is -Z to match the existing cabinet coordinates.
   for(const root of instance.rootNodes)root.parent=cabinet.root;
   const imported=instance.rootNodes.flatMap(root=>root.getChildMeshes()).filter(m=>m.getTotalVertices()>0);
   if(!imported.length){for(const root of instance.rootNodes)root.dispose();continue}
   // The game owns the tray, moving gantry and claw. Suppress their baked counterparts.
   const baked=/linear gantry rail|cross gantry rail|carriage|cable guide|claw|prize tray/i;
   const matches=mesh=>{for(let n=mesh;n&&n!==cabinet.root;n=n.parent)if(baked.test(n.name))return true;return false};
   if(!imported.some(matches)){for(const root of instance.rootNodes)root.dispose();continue}
   for(const mesh of imported){mesh.metadata={...mesh.metadata,cabinetGLB:true};mesh.receiveShadows=true;mesh.checkCollisions=false;if(matches(mesh))mesh.setEnabled(false);}
   // Keep the independent numbered cages and labels, and the old invisible collision shell.
   for(const mesh of existing){let game=false;for(let p=mesh;p&&p!==cabinet.root;p=p.parent)if(p.metadata?.gameplay){game=true;break}if(game||mesh.name==="KEY BOX")continue;mesh.visibility=0;mesh.isPickable=false;}
  }
 }catch(e){console.warn("GLB model load failed; keeping procedural cabinet",e)}
 // Keep the asset container alive; cloned materials and geometries are shared.
}
