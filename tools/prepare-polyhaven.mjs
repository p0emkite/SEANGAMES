import {mkdir,readFile,writeFile,rename,stat} from "node:fs/promises";
import {join} from "node:path";
import sharp from "sharp";
const root="public/textures/polyhaven";
await mkdir(root,{recursive:true});
const version=3;
const specs=[{id:"white_stucco",key:"wall"},{id:"floor_tiles_06",key:"floor"}];
const out={version,assets:{}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
async function download(id,map){
 const url="https://dl.polyhaven.org/file/ph-assets/Textures/png/4k/"+id+"/"+id+"_"+map+"_4k.png";
 let last;
 for(let i=0;i<2;i++){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(45000),headers:{"User-Agent":"SEANGAMES-asset-build/1.0"}});
   if(!r.ok)throw Error("HTTP "+r.status);
   const buffer=Buffer.from(await r.arrayBuffer());
   if(buffer.length<1000||buffer.subarray(0,8).toString("hex")!=="89504e470d0a1a0a")throw Error("Not a PNG");
   return buffer;
  }catch(e){last=e;}
 }
 throw Error(url+": "+last?.message);
}
async function whiteMarble(source){
 // Neutralize the brown/beige checker contrast using a coarse local luminance field.
 // Keep photographed high-frequency veins, fine scuffs and seam detail.
 const {data,info}=await sharp(source).resize(4096,4096,{fit:"fill"}).removeAlpha().toColourspace("srgb").raw().toBuffer({resolveWithObject:true});
 const {width:w,height:h,channels:c}=info;
 const luminance=Buffer.alloc(w*h);
 for(let i=0,j=0;i<luminance.length;i++,j+=c)luminance[i]=Math.round(data[j]*.2126+data[j+1]*.7152+data[j+2]*.0722);
 const n=128;
 const low=await sharp(luminance,{raw:{width:w,height:h,channels:1}}).resize(n,n,{fit:"fill"}).blur(1.6).toColourspace("b-w").raw().toBuffer();
 const output=Buffer.alloc(w*h*3);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1)*(n-1),v=y/(h-1)*(n-1),x0=Math.floor(u),y0=Math.floor(v),x1=Math.min(n-1,x0+1),y1=Math.min(n-1,y0+1),a=u-x0,b=v-y0;
  const local=(low[y0*n+x0]*(1-a)+low[y0*n+x1]*a)*(1-b)+(low[y1*n+x0]*(1-a)+low[y1*n+x1]*a)*b;
  const i=y*w+x,l=luminance[i];
  const detail=(l-local)*.46;
  const value=clamp(244+detail+(local-170)*.025,180,253);
  output[i*3]=Math.round(value);output[i*3+1]=Math.round(value);output[i*3+2]=Math.round(value-.4);
 }
 return sharp(output,{raw:{width:w,height:h,channels:3}}).webp({quality:91}).toBuffer();
}
async function packRough(source,isFloor){
 const {data,info}=await sharp(source).resize(2048,2048,{fit:"fill"}).toColourspace("b-w").raw().toBuffer({resolveWithObject:true});
 const rgb=Buffer.alloc(info.width*info.height*3);
 for(let i=0;i<info.width*info.height;i++){
  rgb[i*3]=255;rgb[i*3+1]=Math.round(isFloor?clamp(data[i]*.72,65,175):clamp(data[i],145,255));rgb[i*3+2]=0;
 }
 return sharp(rgb,{raw:{width:info.width,height:info.height,channels:3}}).png().toBuffer();
}
async function prepare(spec){
 const dir=join(root,spec.key);await mkdir(dir,{recursive:true});
 const names=["albedo.webp","normal.png","orm.png","albedo-mobile.webp"],files=names.map(n=>join(dir,n));
 const tag=join(dir,"prepared-v"+version);
 try{await stat(tag);await Promise.all(files.map(async p=>{if((await stat(p)).size<1000)throw Error("empty cache")}));return true}catch{}
 try{
  const diffuse=await download(spec.id,"diff");
  const albedo=spec.key==="floor"?await whiteMarble(diffuse):await sharp(diffuse).resize(4096,4096,{fit:"fill"}).removeAlpha().webp({quality:91}).toBuffer();
  const normal=await sharp(await download(spec.id,"nor_gl")).resize(2048,2048,{fit:"fill"}).removeAlpha().png().toBuffer();
  const orm=await packRough(await download(spec.id,"rough"),spec.key==="floor");
  const mobileAlbedo=await sharp(albedo).resize(1024,1024,{fit:"fill"}).webp({quality:88}).toBuffer();
  for(const [i,buffer] of [albedo,normal,orm,mobileAlbedo].entries()){
   if(buffer.length>25*1024*1024)throw Error("Cloudflare asset too large");
   await writeFile(files[i]+".tmp",buffer);await rename(files[i]+".tmp",files[i]);
  }
  await writeFile(tag,"ok");
  console.log("Prepared Poly Haven "+spec.id+" ("+[albedo,normal,orm].map(x=>x.length).join(", ")+" bytes)");
  return true;
 }catch(e){console.warn("Poly Haven "+spec.id+" unavailable; procedural fallback retained:",e.message);return false}
}
for(const spec of specs){
 if(await prepare(spec))out.assets[spec.key]={source:spec.id,albedo:spec.key+"/albedo.webp",normal:spec.key+"/normal.png",orm:spec.key+"/orm.png",mobileAlbedo:spec.key+"/albedo-mobile.webp"};
}
await writeFile(join(root,"manifest.json"),JSON.stringify(out,null,2));
console.log("Poly Haven manifest:",JSON.stringify(out));
