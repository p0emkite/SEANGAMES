import {mkdir,writeFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import {join} from "node:path";
import sharp from "sharp";
import {unzipSync} from "fflate";
const root="public/textures/ambientcg";await mkdir(root,{recursive:true});const manifest={assets:{}};
for(const [key,id] of [["plastic","Plastic004"],["metal","Metal027"]]){
 try{
  const r=await fetch("https://ambientcg.com/get?file="+id+"_1K-JPG.zip",{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error("HTTP "+r.status);
  const zip=unzipSync(new Uint8Array(await r.arrayBuffer()));
  const find=pattern=>{const name=Object.keys(zip).find(n=>pattern.test(n));if(!name)throw Error("Missing map "+pattern);return Buffer.from(zip[name])};
  const source=find(/_Color\.jpg$/i),norm=find(/_NormalGL\.jpg$/i),rough=find(/_Roughness\.jpg$/i);
  // Neutralize the source brown/black tint while preserving texture detail and original yellow/pink/silver material tint.
  const color=await sharp(source).resize(1024,1024).greyscale().normalise().linear(.19,200).jpeg({quality:88}).toBuffer();
  const normal=await sharp(norm).resize(1024,1024).jpeg({quality:94}).toBuffer();
  const raw=await sharp(rough).resize(1024,1024).toColourspace("b-w").raw().toBuffer();
  const rgb=Buffer.alloc(1024*1024*3);for(let i=0;i<1024*1024;i++){rgb[i*3]=255;rgb[i*3+1]=Math.round(raw[i]*(key==="plastic"?.65:.48));rgb[i*3+2]=0}
  const orm=await sharp(rgb,{raw:{width:1024,height:1024,channels:3}}).png().toBuffer();
  const entry={color:key+"-color.jpg",normal:key+"-normal.jpg",orm:key+"-orm.png"};
  for(const [name,buf] of [[entry.color,color],[entry.normal,normal],[entry.orm,orm]])await writeFile(join(root,name),buf);
  manifest.assets[key]=entry;console.log("ambientCG prepared",id);
 }catch(e){console.warn("ambientCG fallback",id,e.message)}
}
await writeFile(join(root,"manifest.json"),JSON.stringify(manifest));
