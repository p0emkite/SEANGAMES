import {mkdir,readFile,writeFile,rename} from "node:fs/promises";
import {join} from "node:path";import {homedir} from "node:os";import {createHash} from "node:crypto";
import {unzipSync} from "fflate";import sharp from "sharp";
const root="public/textures/carpet016",cache=join(homedir(),".bun/install/cache","seangames-carpet016-v1"),previous="https://seangames.rkttldus.workers.dev/textures/carpet016/";
const source="https://ambientcg.com/get?file=Carpet016_1K-JPG.zip";
await mkdir(root,{recursive:true});
const valid=(m)=>m?.source===source&&["color","normal","roughness"].every(k=>/^[a-f0-9]{24}\.webp$/.test(m[k]));
async function read(dir){const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));if(!valid(m))throw Error("Invalid manifest");const maps=await Promise.all(["color","normal","roughness"].map(async k=>{const b=await readFile(join(dir,m[k]));if(createHash("sha256").update(b).digest("hex").slice(0,24)!==m[k].slice(0,24))throw Error("Hash mismatch");return [m[k],b]}));return {m,maps}}
async function save(dir,data){await mkdir(dir,{recursive:true});for(const [n,b] of data.maps)await writeFile(join(dir,n),b);await writeFile(join(dir,"manifest.json"),JSON.stringify(data.m))}
async function fetchBytes(url,ms){const r=await fetch(url,{signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error("HTTP "+r.status);return Buffer.from(await r.arrayBuffer())}
let data;
for(const dir of [root,cache])try{data=await read(dir);break}catch{}
if(!data)try{const m=JSON.parse((await fetchBytes(previous+"manifest.json",8000)).toString());if(!valid(m))throw Error("Invalid previous manifest");const maps=await Promise.all(["color","normal","roughness"].map(async k=>{const b=await fetchBytes(previous+m[k],15000);if(createHash("sha256").update(b).digest("hex").slice(0,24)!==m[k].slice(0,24))throw Error("Hash mismatch");return [m[k],b]}));data={m,maps}}catch{}
if(!data)try{
 const zip=unzipSync(await fetchBytes(source,60000)),m={source},maps=[];
 for(const [k,match] of [["color",/_Color\.jpg$/i],["normal",/_NormalGL\.jpg$/i],["roughness",/_Roughness\.jpg$/i]]){const n=Object.keys(zip).find(n=>match.test(n));if(!n)throw Error("Missing "+k);const b=await sharp(zip[n]).resize(1024,1024,{fit:"inside"}).webp({quality:k==="color"?85:92}).toBuffer();const name=createHash("sha256").update(b).digest("hex").slice(0,24)+".webp";m[k]=name;maps.push([name,b])}data={m,maps};
}catch(e){console.warn("Carpet016 original unavailable; using in-game textile fallback:",e.message)}
if(data){await save(root,data);try{await save(cache,data)}catch{}console.log("Carpet016 prepared maps available")}
