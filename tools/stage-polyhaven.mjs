// Normal builds use prepared textures only, never raw Poly Haven originals.
import {mkdir,readFile,writeFile,rename} from "node:fs/promises";
import {join} from "node:path";
import {homedir} from "node:os";
const root="public/textures/polyhaven",version=3;
const previous=new URL("https://seangames.rkttldus.workers.dev/textures/polyhaven/");
const maps={albedo:"albedo.webp",normal:"normal.png",orm:"orm.png",mobileAlbedo:"albedo-mobile.webp"};
const specs={wall:"white_stucco",floor:"floor_tiles_06"};
const manifest={version,assets:{}};
const good=(b,name)=>b.length>=1000&&b.length<=25*1024*1024&&(name.endsWith(".png")?b.subarray(0,8).toString("hex")==="89504e470d0a1a0a":b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP");
const cacheRoots=[join(homedir(),".bun/install/cache","seangames-polyhaven-v"+version),join(homedir(),".npm","seangames-polyhaven-v"+version)];
await mkdir(root,{recursive:true});
let old=null;
async function getOld(){
 if(old!==null)return old;
 try{const r=await fetch(new URL("manifest.json",previous),{signal:AbortSignal.timeout(8000),cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);const m=await r.json();old=m.version===version?m.assets||{}:{}}catch(e){console.warn("Previous prepared texture manifest unavailable:",e.message);old={}}
 return old;
}
async function readMaps(dir){return Promise.all(Object.values(maps).map(async name=>{const b=await readFile(join(dir,name));if(!good(b,name))throw Error("Invalid "+name);return b}))}
async function saveMaps(dir,files){await mkdir(dir,{recursive:true});for(const [i,name] of Object.values(maps).entries()){const file=join(dir,name);await writeFile(file+".tmp",files[i]);await rename(file+".tmp",file)}}
for(const [key,source] of Object.entries(specs)){
 const dir=join(root,key);let files=null;
 for(const candidate of [dir,...cacheRoots.map(r=>join(r,key))]){
  try{files=await readMaps(candidate);console.log("Using prepared maps:",candidate);break}catch{}
 }
 if(!files)try{
   const entry=(await getOld())[key];if(!entry||entry.source!==source)throw Error("No matching prepared maps");
   files=await Promise.all(Object.entries(maps).map(async ([kind,name])=>{
    if(typeof entry[kind]!=="string")throw Error("Missing "+kind);
    const url=new URL(entry[kind],previous);if(url.origin!==previous.origin||!url.pathname.startsWith(previous.pathname))throw Error("Invalid texture URL");
    const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("HTTP "+r.status);
    const b=Buffer.from(await r.arrayBuffer());if(!good(b,name))throw Error("Invalid "+name);return b;
   }));
   console.log("Reused previous deployment's prepared maps:",key);
 }catch(e){files=null;console.warn("No prepared maps for "+key+"; retaining procedural fallback:",e.message)}
 if(files){await saveMaps(dir,files);for(const cache of cacheRoots)try{await saveMaps(join(cache,key),files)}catch(e){console.warn("Optional cache unavailable:",e.message)}manifest.assets[key]={source,...Object.fromEntries(Object.entries(maps).map(([kind,name])=>[kind,key+"/"+name]))}}
}
await writeFile(join(root,"manifest.json"),JSON.stringify(manifest,null,2));
