import {Texture,PBRMaterial,StandardMaterial,Color3,FresnelParameters} from "@babylonjs/core";
const root=import.meta.env.BASE_URL+"textures/ambientcg/";
export function refineGlass(scene,{mobile=false}={}){
 for(const m of scene.materials){
  if(!/glass|glazing|acrylic edge/i.test(m.name))continue;
  const acrylic=/acrylic/i.test(m.name),edge=/edge/i.test(m.name);
  m.backFaceCulling=false;
  if(m instanceof PBRMaterial){m.indexOfRefraction=acrylic?1.49:1.52;m.metallic=0;m.roughness=acrylic?.12:.055;m.alpha=edge?.66:acrylic?.24:.11;m.useRadianceOverAlpha=true;m.useSpecularOverAlpha=true;m.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;m.clearCoat.isEnabled=true;m.clearCoat.intensity=.7;m.clearCoat.roughness=.07}
  else if(m instanceof StandardMaterial){m.alpha=edge?.66:acrylic?.24:.11;m.specularColor=new Color3(.8,.8,.8);m.specularPower=112;m.alphaMode=2;m.opacityFresnelParameters=new FresnelParameters();m.opacityFresnelParameters.leftColor=new Color3(.5,.5,.5);m.opacityFresnelParameters.rightColor=new Color3(.10,.10,.10);m.opacityFresnelParameters.power=2}
 }
}
function load(scene,url,gamma){return new Promise((resolve,reject)=>{const t=new Texture(root+url,scene,false,true,Texture.TRILINEAR_SAMPLINGMODE,()=>resolve(t),(_,e)=>{t.dispose();reject(e||Error(url))});t.gammaSpace=gamma;t.anisotropicFilteringLevel=4})}
export async function installMachineTextures(scene,{mobile=false}={}){
 const r=await fetch(root+"manifest.json");if(!r.ok)return;const manifest=await r.json();
 for(const [key,entry] of Object.entries(manifest.assets||{})){
  const targets=scene.materials.filter(m=>key==="plastic"?/^cage(?: pink)?(?: PBR)?$/i.test(m.name):/^(metal|key silver metal|claw anodized pink metal|cabinet|locker cabinet|locker pearl cabinet)(?: PBR)?$/i.test(m.name));
  if(!targets.length)continue;
  try{
   const color=await load(scene,entry.color,true);
   const normal=mobile?null:await load(scene,entry.normal,false),orm=mobile?null:await load(scene,entry.orm,false);
   for(const m of targets){
    if(m instanceof PBRMaterial){m.albedoTexture=color;m.bumpTexture=normal;normal.level=key==="plastic"?.32:.24;m.invertNormalMapY=true;m.metallicTexture=orm;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=false;m.metallic=key==="metal"&&!/cabinet/i.test(m.name)?.72:0;m.roughness=1;}
    else if(m instanceof StandardMaterial)m.diffuseTexture=color;
   }
   document.documentElement.dataset[key+"Texture"]="loaded";
  }catch(e){console.warn("ambientCG material fallback",key,e)}
 }
}
