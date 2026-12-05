import {DynamicTexture,PBRMaterial,StandardMaterial,Color3,FresnelParameters} from "@babylonjs/core";
// Original subtle orange-peel micro relief, not a dark photograph multiplied onto paint.
function powderNormal(scene){
 const n=128,t=new DynamicTexture("powder coat micro relief",{width:n,height:n},scene,true),c=t.getContext(),im=c.createImageData(n,n);
 let seed=719;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const h=Float32Array.from({length:n*n},random),at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(at(x+1,y)-at(x-1,y))*.11,b=(at(x,y+1)-at(x,y-1))*.11,l=Math.hypot(a,b,1),i=(y*n+x)*4;im.data[i]=128-127*a/l;im.data[i+1]=128-127*b/l;im.data[i+2]=128+127/l;im.data[i+3]=255}
 c.putImageData(im,0,0);t.update();t.gammaSpace=false;t.uScale=8;t.vScale=8;t.level=.16;return t;
}
export function applyMachineFinishes(scene,{mobile=false}={}){
 const normal=mobile?null:powderNormal(scene);
 for(const m of scene.materials){
  const name=m.name.replace(/ PBR$/,"");
  const plastic=/^cage(?: pink)?$/.test(name),paint=/^(cabinet|locker cabinet|locker pearl cabinet|locker interior|ivory|trim|counter|claw anodized pink metal|acrylic edge)$/.test(name)&&name!=="acrylic edge",metal=/^(metal|key silver metal)$/.test(name);
  if(!plastic&&!paint&&!metal)continue;
  if(m instanceof PBRMaterial){
   // Pigment is a dielectric coating over steel: its visible metallic factor is near zero.
   m.albedoTexture=null;m.metallicTexture=null;m.bumpTexture=paint?normal:null;
   m.metallic=metal?.82:0;m.roughness=metal?.33:plastic?.43:.36;
   m.clearCoat.isEnabled=!metal;m.clearCoat.intensity=plastic?.12:.22;m.clearCoat.roughness=.35;
   if(plastic)m.albedoColor=Color3.FromHexString(name==="cage"?"#f6cf45":"#f48bb5").toLinearSpace();
  }else if(m instanceof StandardMaterial){
   m.diffuseTexture=null;m.bumpTexture=null;m.specularColor=new Color3(metal?.62:plastic?.19:.26,metal?.62:plastic?.19:.26,metal?.62:plastic?.19:.26);m.specularPower=metal?80:plastic?38:56;
   if(plastic)m.diffuseColor=Color3.FromHexString(name==="cage"?"#f6cf45":"#f48bb5");
  }
 }
}
export function refineGlass(scene,{mobile=false}={}){
 for(const m of scene.materials){
  if(!/glass|glazing|acrylic edge/i.test(m.name))continue;
  const acrylic=/acrylic/i.test(m.name),edge=/edge/i.test(m.name);
  m.backFaceCulling=false;
  if(m instanceof PBRMaterial){m.indexOfRefraction=acrylic?1.49:1.52;m.metallic=0;m.roughness=acrylic?.12:.055;m.alpha=edge?.66:acrylic?.24:.11;m.useRadianceOverAlpha=true;m.useSpecularOverAlpha=true;m.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;m.clearCoat.isEnabled=true;m.clearCoat.intensity=.7;m.clearCoat.roughness=.07}
  else if(m instanceof StandardMaterial){m.alpha=edge?.66:acrylic?.24:.11;m.specularColor=new Color3(.8,.8,.8);m.specularPower=112;m.alphaMode=2;m.opacityFresnelParameters=new FresnelParameters();m.opacityFresnelParameters.leftColor=new Color3(.5,.5,.5);m.opacityFresnelParameters.rightColor=new Color3(.10,.10,.10);m.opacityFresnelParameters.power=2}
 }
}
