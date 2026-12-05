import {PBRMaterial,StandardMaterial,Color3,Texture,DynamicTexture} from "@babylonjs/core";
// White, non-glossy textile fallback. Real ambientCG maps replace it when available.
export function makeTrayCarpet(scene){
 const base=import.meta.env.BASE_URL+"textures/carpet016/";
 const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;
 const m=mobile?new StandardMaterial("Carpet016 textile",scene):new PBRMaterial("Carpet016 textile",scene);
 const fallback=new DynamicTexture("carpet fiber fallback",128,scene,false);
 const ctx=fallback.getContext();let seed=39;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 ctx.fillStyle="#f6f6f6";ctx.fillRect(0,0,128,128);
 for(let i=0;i<4500;i++){const x=rand()*128,y=rand()*128,v=Math.round(218+rand()*37);ctx.strokeStyle="rgba("+v+","+v+","+v+",.45)";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*3-1.5,y+rand()*4-2);ctx.stroke()}fallback.update();
 const setColor=t=>{if(mobile){m.diffuseTexture=t;m.diffuseColor=Color3.White();m.specularColor=new Color3(.025,.025,.025)}else{m.albedoTexture=t;m.albedoColor=Color3.White();m.metallic=0;m.roughness=.98;m.clearCoat.isEnabled=false}};
 setColor(fallback);
 // All panels share this material, so asynchronous map updates propagate to both cabinets.
 fetch(base+"manifest.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("Carpet maps unavailable");return r.json()}).then(a=>{
  const load=(p,gamma,ok)=>{if(!p)return;const t=new Texture(base+p,scene,mobile,true,mobile?Texture.BILINEAR_SAMPLINGMODE:Texture.TRILINEAR_SAMPLINGMODE,()=>ok(t),()=>t.dispose());t.gammaSpace=gamma;t.anisotropicFilteringLevel=mobile?1:8};
  // Recolor only albedo. Preserve relative fiber luminance; retain the original normal and roughness maps.
  if(a.color){const image=new Image();image.onload=()=>{try{const size=mobile?512:1024,t=new DynamicTexture("white Carpet016 albedo",{width:size,height:size},scene,!mobile);const c=t.getContext();c.drawImage(image,0,0,size,size);const pixels=c.getImageData(0,0,size,size),d=pixels.data;let avg=0;for(let i=0;i<d.length;i+=4)avg+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];avg/=d.length/4;for(let i=0;i<d.length;i+=4){const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],v=Math.round(Math.max(200,Math.min(255,244+(lum-avg)*.70)));d[i]=d[i+1]=d[i+2]=v}c.putImageData(pixels,0,0);t.update();t.gammaSpace=true;setColor(t)}catch(e){console.warn("White carpet fallback retained",e)}};image.src=base+a.color}
  if(!mobile){load(a.normal,false,t=>{m.bumpTexture=t;t.level=.45;m.invertNormalMapY=true});load(a.roughness,false,t=>{m.metallicTexture=t;m.metallic=0;m.roughness=1;m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;m.useMetallnessFromMetallicTextureBlue=false})}
 }).catch(e=>console.warn("Carpet016: using textile fallback",e.message));
 return m;
}
