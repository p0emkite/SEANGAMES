import {Mesh,VertexData,StandardMaterial,Color3,TransformNode} from "@babylonjs/core";
import {contours} from "d3-contour";
import earcut from "earcut";
export function installWallSign(scene,parent){
 const root=new TransformNode("SEAN raised wall lettering",scene);root.parent=parent;root.position.set(0,2.35,6.86);
 const image=new Image();
 image.onload=()=>{
  if(scene.isDisposed)return;
  const w=768,h=Math.round(w*image.naturalHeight/image.naturalWidth),canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);const pixels=ctx.getImageData(0,0,w,h).data;
  const alpha=new Float32Array(w*h),white=new Float32Array(w*h);
  for(let i=0;i<alpha.length;i++){const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2],a=pixels[i*4+3];alpha[i]=a/255;white[i]=Math.min(r,g,b)>215&&Math.max(r,g,b)-Math.min(r,g,b)<35?a/255:0}
  function smoothMask(src){const dst=new Float32Array(src.length);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;dst[i]=(src[i]*4+2*(src[i-1]+src[i+1]+src[i-w]+src[i+w])+src[i-w-1]+src[i-w+1]+src[i+w-1]+src[i+w+1])/16}return dst}
  function outline(src){return contours().size([w,h]).smooth(true).thresholds([.5])(smoothMask(src))[0].coordinates}
  const width=1.48,scale=width/w,front=-.035,back=-.003;
  const make=()=>({p:[],i:[],n:[]}),gold=make(),ink=make(),edge=make();
  const point=(x,y,z)=>[(x-w/2)*scale,(h/2-y)*scale,z];
  function simplify(r){
   const a=r.slice(0,-1);if(a.length<4)return a;
   const out=[];for(let i=0;i<a.length;i++){const p=a[(i+a.length-1)%a.length],q=a[i],n=a[(i+1)%a.length],u=[q[0]-p[0],q[1]-p[1]],v=[n[0]-q[0],n[1]-q[1]],l=Math.hypot(...u)*Math.hypot(...v);
    if(l&&Math.abs(u[0]*v[1]-u[1]*v[0])/l>.025)out.push(q);
   }return out.length>=3?out:a;
  }
  function ringArea(r){return r.reduce((sum,p,i)=>{const q=r[(i+1)%r.length];return sum+p[0]*q[1]-q[0]*p[1]},0)/2}
  function addFace(polys,data,z,extrude){
   for(const polygon of polys){
    if(Math.abs(ringArea(polygon[0]))<4)continue;
    const rings=polygon.map(simplify).filter(r=>r.length>=3&&Math.abs(ringArea(r))>3);if(!rings.length)continue;
    const flat=[],holes=[];for(let j=0;j<rings.length;j++){if(j)holes.push(flat.length/2);for(const p of rings[j])flat.push(...p)}
    const ids=earcut(flat,holes,2),base=data.p.length/3;
    for(let i=0;i<flat.length;i+=2){data.p.push(...point(flat[i],flat[i+1],z));data.n.push(0,0,-1)}
    for(let i=0;i<ids.length;i+=3)data.i.push(base+ids[i],base+ids[i+1],base+ids[i+2]);
    if(!extrude)continue;
    for(const ring of rings){
     const n=ring.length,base=edge.p.length/3,sign=ringArea(rings[0])>0?1:-1;
     const normals=ring.map((p,i)=>{const prev=ring[(i+n-1)%n],next=ring[(i+1)%n],a=[p[0]-prev[0],p[1]-prev[1]],b=[next[0]-p[0],next[1]-p[1]],la=Math.hypot(...a)||1,lb=Math.hypot(...b)||1,x=sign*(a[1]/la+b[1]/lb),y=sign*(a[0]/la+b[0]/lb),l=Math.hypot(x,y)||1;return [x/l,y/l]});
     for(let i=0;i<n;i++){const p=ring[i],normal=normals[i];edge.p.push(...point(...p,front),...point(...p,back));edge.n.push(...normal,0,...normal,0)}
     for(let i=0;i<n;i++){const a=base+2*i,b=base+2*((i+1)%n);edge.i.push(a,b,a+1,b,b+1,a+1)}
    }
   }
  }
  addFace(outline(alpha),gold,front,true);addFace(outline(white),ink,front-.0005,false);
  for(const [id,data,hex,emission] of [[1,gold,"#DECBAE",.18],[2,ink,"#FFFDF5",.35],[3,edge,"#C8B495",.06]]){
   if(!data.i.length)continue;const m=new Mesh("raised logo "+id,scene);m.parent=root;m.isPickable=false;
   const v=new VertexData();v.positions=data.p;v.indices=data.i;v.normals=data.n;v.applyToMesh(m);
   const mat=new StandardMaterial("sign:raised logo "+id,scene);mat.diffuseColor=Color3.FromHexString(hex);mat.emissiveColor=mat.diffuseColor.scale(emission);mat.specularColor=new Color3(.33,.30,.25);mat.specularPower=72;mat.backFaceCulling=false;m.material=mat;
  }
 };
 image.onerror=()=>console.warn("Wall logo source unavailable");image.src=import.meta.env.BASE_URL+"images/sean-logo.webp";
 return root;
}
