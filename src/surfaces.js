import {DynamicTexture} from "@babylonjs/core";

// Deterministic, seamless value noise. Grid sizes divide the texture period.
function noise(seed){
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 function grid(n){const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=rand();return (u,v)=>{
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),sx=x-i,sy=y-j;
  const fx=sx*sx*(3-2*sx),fy=sy*sy*(3-2*sy),p=(k,l)=>a[((l%n+n)%n)*n+(k%n+n)%n];
  const lo=p(i,j)*(1-fx)+p(i+1,j)*fx,hi=p(i,j+1)*(1-fx)+p(i+1,j+1)*fx;return lo*(1-fy)+hi*fy;
 }}
 return {rand,grid};
}
export function makeSilk(scene,n=512){
 const {grid}=noise(1341),low=grid(32),med=grid(96),fine=grid(192);
 const h=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,w=(low(u,v)-.5)*.014;
  h[y*n+x]=.46*med(u+w,v-w)+.35*fine(u,v)+.19*low(u,v);
 }
 const color=new DynamicTexture("silk wallpaper albedo",{width:n,height:n},scene,true);
 const normal=new DynamicTexture("silk wallpaper micro relief",{width:n,height:n},scene,true);
 const cc=color.getContext(),nc=normal.getContext(),ci=cc.createImageData(n,n),ni=nc.createImageData(n,n);
 const sample=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,v=sample(x,y),tone=249+(v-.5)*10;
  ci.data.set([tone,tone,tone-1,255],i);
  const dx=(sample(x+1,y)-sample(x-1,y))*.72,dy=(sample(x,y+1)-sample(x,y-1))*.72,len=Math.hypot(dx,dy,1);
  ni.data.set([128-127*dx/len,128-127*dy/len,128+127/len,255],i);
 }
 cc.putImageData(ci,0,0);nc.putImageData(ni,0,0);color.update();normal.update();
 for(const t of [color,normal]){t.uScale=12;t.vScale=3;t.anisotropicFilteringLevel=16}
 normal.gammaSpace=false;normal.level=.42;
 return {color,normal};
}

export function makeMarble(scene,size=3072){
 const tex=new DynamicTexture("Carrara marble tile atlas",{width:size,height:size},scene,true),c=tex.getContext();
 const {rand,grid}=noise(91238);
 const nx=14,nz=20,tw=size/nx,th=size/nz;
 const cloud=grid(40),cloud2=grid(95),warp=grid(83),grain=grid(256);
 const img=c.createImageData(size,size),a=img.data;
 // Tile-by-tile rotation and variable vein density, with warped multi-scale mineral fields.
 const tiles=Array.from({length:nx*nz},()=>({angle:rand()*Math.PI,ox:rand()*8,oy:rand()*8,base:248+rand()*4,strength:.48+rand()*.66,phase:rand()*6.28}));
 const co=tiles.map(t=>Math.cos(t.angle)),si=tiles.map(t=>Math.sin(t.angle));
 for(let y=0;y<size;y++){
  const row=Math.min(nz-1,Math.floor(y/th)),v=y/th-row;
  for(let x=0;x<size;x++){
   const col=Math.min(nx-1,Math.floor(x/tw)),u=x/tw-col,id=row*nx+col,t=tiles[id],p=(y*size+x)*4;
   // Very fine grout, about 2 mm in world units.
   if(Math.min(u,1-u)*tw<.45||Math.min(v,1-v)*th<.45){a[p]=226;a[p+1]=225;a[p+2]=223;a[p+3]=255;continue}
   const X=(u-.5)*co[id]-(v-.5)*si[id],Y=(u-.5)*si[id]+(v-.5)*co[id];
   const U=(X+t.ox)*.083,V=(Y+t.oy)*.083;
   const n=cloud(U,V),m=cloud2(U,V),w=warp(U,V);
   const broad=Math.max(0,Math.sin((X*.80+Y*.38+n*.72+m*.20)*11+t.phase)-.63);
   const fault=Math.abs(Math.sin((Y*.72+X*.25+n*.65+w*.24)*13+t.phase*.7));
   const narrow=Math.exp(-fault*fault*60)*Math.max(0,(m-.22)*1.28);
   const fine=Math.exp(-Math.pow(Math.abs(Math.sin((Y*.41-X*.24+w*.38+m*.18)*21+t.phase)),2)*145)*Math.max(0,n-.30);
   const value=t.base-8*Math.max(0,n-.20)-t.strength*(broad*28+narrow*25+fine*16)+(grain(U,V)-.5)*2;
   a[p]=value;a[p+1]=value+.3;a[p+2]=value+1.1;a[p+3]=255;
  }
 }
 c.putImageData(img,0,0);tex.update();tex.anisotropicFilteringLevel=16;
 return tex;
}
