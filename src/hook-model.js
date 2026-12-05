import {fingerPointAt,openAngle} from "./claw-geometry.js";
import {cageScale,eraserSpec,keySpecs,keyHeadHole} from "./cage-geometry.js";
const half=.0525*cageScale,bar=.0075*cageScale/2,tipRadius=.0036;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function apertureCrossing(a,b){
 let best=null;
 for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
  const plane=sign*half,delta=b[axis]-a[axis];
  if(Math.abs(delta)<1e-8||sign*delta>=0||sign*a[axis]<half||sign*b[axis]>half)continue;
  const t=(plane-a[axis])/delta;if(t<0||t>1)continue;
  const p=a.map((v,k)=>v+(b[k]-v)*t),uv=p.filter((_,k)=>k!==axis);
  if(!uv.every(v=>Math.abs(v)>bar+tipRadius&&Math.abs(v)<half-bar-tipRadius))continue;
  if(!best||t<best.t)best={axis,sign,t,p};
 }
 return best;
}
export function inside(p){return p.every(v=>Math.abs(v)<half+tipRadius)}
export function insideSolid(p,spec,r=tipRadius){return p.every((v,k)=>Math.abs(v-spec[k+3]*cageScale)<spec[k]*cageScale/2+r)}
export function findInsertion(s,i,desired,rails,toLocal,toWorld,previous=null){
 // Follow the actual tip trajectory from the open angle; record crossings through a free cell.
 let prev=toLocal(fingerPointAt(s,i,6,openAngle)),entry=previous&&inside(prev)?previous:null,best=null;
 for(let a=openAngle;;a=Math.max(desired,a-.0125)){
  const tip=toLocal(fingerPointAt(s,i,6,a));
  entry=apertureCrossing(prev,tip)||entry;
  if(entry&&!inside(tip))entry=null;
  if(entry&&insideSolid(tip,eraserSpec,.001)){break}
  if(entry&&inside(tip)){
   // A hook must have a tip inside and a curved segment immediately below a real bar.
   for(let j=4;j<=6;j+=.25){
    const local=toLocal(fingerPointAt(s,i,j,a)),worldTip=toWorld(local);
    for(const [w,h,d,x,y,z] of rails){
     const p=[clamp(local[0],x-w/2,x+w/2),clamp(local[1],y-h/2,y+h/2),clamp(local[2],z-d/2,z+d/2)];
     const dist=Math.hypot(...p.map((v,k)=>v-local[k]));
     if(dist>.0065)continue;
     const wp=toWorld(p),dy=wp[1]-worldTip[1];
     // Only load-bearing rail surfaces, not the eraser or the outside of a vertical bar.
     const axis=w>=h&&w>=d?0:d>=h?2:1;
     const edge=[...p];edge[axis]+=.01;const e=toWorld(edge);
     if(Math.abs(e[1]-wp[1])>.0085||dy<-.0015||dy>.0065)continue;
     const score=dist+.25*Math.abs(dy-.002);
     if(!best||score<best.score)best={i,j,p,dist,score,angle:a,under:true,lateral:false,kind:"hole",entry};
    }
   }
  }
  if(a<=desired+1e-9)break;prev=tip;
 }
 return best;
}
export function keyOpeningHit(s,i,angle,toLocal,toWorld){
 // Key bow is a ring in the XZ plane. Require the tip to be inside its aperture,
 // and the curved section below a real rim. No solid-key proximity award.
 const [w,h,d,x,y,z]=keySpecs[0].map(v=>v*cageScale);
 const tip=toLocal(fingerPointAt(s,i,6,angle)),cx=x+keyHeadHole.x*cageScale,dx=tip[0]-cx,dz=tip[2]-z;
 if(Math.hypot(dx,dz)>keyHeadHole.radius*cageScale-tipRadius||Math.abs(tip[1]-y)>h*.5+.006)return null;
 const radial=Math.hypot(dx,dz);if(radial<.0005)return null;
 const p=[cx+dx/radial*keyHeadHole.radius*cageScale,y-h*.5,z+dz/radial*keyHeadHole.radius*cageScale],world=toWorld(p),t=toWorld(tip);
 if(world[1]<t[1]-.002||world[1]-t[1]>.0065)return null;
 return {i,j:6,p,angle,dist:Math.hypot(...p.map((v,k)=>v-tip[k])),score:.006,under:true,lateral:false,kind:"key"};
}
export function triangleQuality(hits){
 if(hits.length!==3)return 0;
 const [a,b,c]=hits.map(h=>h.p),u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
 return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
}
