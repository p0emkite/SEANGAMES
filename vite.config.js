import {defineConfig} from "vite";
import {execFileSync} from "node:child_process";
import {createHash,randomUUID} from "node:crypto";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {resolve,join,extname} from "node:path";
import {readFileSync} from "node:fs";
const pkg=JSON.parse(readFileSync(new URL("./package.json",import.meta.url),"utf8"));
function buildId(){
 const supplied=process.env.WORKERS_CI_COMMIT_SHA||process.env.GITHUB_SHA;
 if(supplied&&/^[0-9a-f]{7,64}$/i.test(supplied))return supplied;
 try{return execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8",stdio:["ignore","pipe","ignore"]}).trim()}catch{return randomUUID()}
}
const build=buildId();
function releaseAssets(){
 let out;
 return {name:"sean-release-assets",apply:"build",
  configResolved(config){out=resolve(config.root,config.build.outDir)},
  generateBundle(){this.emitFile({type:"asset",fileName:"version.json",source:JSON.stringify({version:pkg.version,build})+"\n"})},
  async closeBundle(){
   const root=join(out,"textures/polyhaven"),path=join(root,"manifest.json");
   let manifest;try{manifest=JSON.parse(await readFile(path,"utf8"))}catch(e){if(e.code==="ENOENT")return;throw e}
   await mkdir(join(root,"hashed"),{recursive:true});
   for(const entry of Object.values(manifest.assets||{}))for(const key of ["albedo","normal","orm","mobileAlbedo"]){
    if(!entry[key])continue;
    const source=join(root,entry[key]),buf=await readFile(source),hash=createHash("sha256").update(buf).digest("hex").slice(0,24),name="hashed/"+hash+extname(source);
    await writeFile(join(root,name),buf);entry[key]=name;
   }
   await writeFile(path,JSON.stringify(manifest,null,2)+"\n");
  }
 };
}
export default defineConfig({define:{__SEAN_BUILD_ID__:JSON.stringify(build)},plugins:[releaseAssets()]});
