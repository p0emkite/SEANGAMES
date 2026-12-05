import {Mesh,VertexData,StandardMaterial,Color3,TransformNode} from "@babylonjs/core";
export function installWallSign(scene,parent){
 const root=new TransformNode("SEAN raised wall lettering",scene);root.parent=parent;root.position.set(0,2.35,6.86);
 const image=new Image();image.src=import.meta.env.BASE_URL+"images/sean-logo.webp";
 image.onload=()=>{
  if(scene.isDisposed)return;
  const w=420,h=Math.round(w*image.naturalHeight/image.naturalWidth),canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);const pixels=ctx.getImageData(0,0,w,h).data;
  const mask=new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++){
   const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2],a=pixels[i*4+3];
   if(a>=150)mask[i]=(Math.min(r,g,b)>215&&Math.max(r,g,b)-Math.min(r,g,b)<35)?2:1;
  }
  const at=(x,y)=>x<0||x>=w||y<0||y>=h?0:mask[y*w+x];
  const groups=[null,{p:[],i:[]},{p:[],i:[]},{p:[],i:[]}];
  const width=1.48,scale=width/w,front=-.035,back=-.003;
  const point=(x,y,z)=>[(x-w/2)*scale,(h/2-y)*scale,z];
  function quad(g,a,b,c,d){const n=g.p.length/3;g.p.push(...a,...b,...c,...d);g.i.push(n,n+1,n+2,n,n+2,n+3)}
  // Horizontal runs form the raised front face; coordinates preserve the source image orientation.
  for(let y=0;y<h;y++)for(let x=0;x<w;){
   const kind=at(x,y);if(!kind){x++;continue}
   let end=x+1;while(end<w&&at(end,y)===kind)end++;
   quad(groups[kind],point(x,y,front),point(end,y,front),point(end,y+1,front),point(x,y+1,front));
   x=end;
  }
  // Only silhouette boundaries receive side walls. Transparent holes remain open to the wall.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(!at(x,y))continue;const e=groups[3];
   if(!at(x-1,y))quad(e,point(x,y,back),point(x,y,front),point(x,y+1,front),point(x,y+1,back));
   if(!at(x+1,y))quad(e,point(x+1,y,front),point(x+1,y,back),point(x+1,y+1,back),point(x+1,y+1,front));
   if(!at(x,y-1))quad(e,point(x,y,back),point(x+1,y,back),point(x+1,y,front),point(x,y,front));
   if(!at(x,y+1))quad(e,point(x,y+1,front),point(x+1,y+1,front),point(x+1,y+1,back),point(x,y+1,back));
  }
  for(const [id,hex,emission] of [[1,"#DECBAE",.18],[2,"#FFFDF5",.35],[3,"#AD9879",.025]]){
   const data=groups[id];if(!data.i.length)continue;
   const m=new Mesh("raised logo "+id,scene);m.parent=root;m.isPickable=false;
   const v=new VertexData();v.positions=data.p;v.indices=data.i;v.normals=[];VertexData.ComputeNormals(v.positions,v.indices,v.normals);v.applyToMesh(m);
   const mat=new StandardMaterial("sign:raised logo "+id,scene);mat.diffuseColor=Color3.FromHexString(hex);mat.emissiveColor=mat.diffuseColor.scale(emission);mat.specularColor=new Color3(.36,.32,.25);mat.specularPower=64;mat.backFaceCulling=false;m.material=mat;
  }
 };
 image.onerror=()=>console.warn("Wall logo source unavailable");
 return root;
}
