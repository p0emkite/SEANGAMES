import {fingerPointAt,openAngle} from "./claw-geometry.js";
export function probeFinger(s,i,angle,rails,toLocal,toWorld){
 const a=i*Math.PI*2/3,rx=Math.cos(a),rz=-Math.sin(a),clamp=(v,l,h)=>Math.max(l,Math.min(h,v));let best=null;
 for(let j=2.5;j<=6;j+=.5){
  const tip=fingerPointAt(s,i,j,angle),local=toLocal(tip);
  for(const [w,h,d,x,y,z] of rails){
   const q=[clamp(local[0],x-w/2,x+w/2),clamp(local[1],y-h/2,y+h/2),clamp(local[2],z-d/2,z+d/2)];
   const dist=Math.hypot(local[0]-q[0],local[1]-q[1],local[2]-q[2]);
   if(dist>.0055)continue;
   const point=toWorld(q),dy=point[1]-tip[1],rad=(point[0]-tip[0])*rx+(point[2]-tip[2])*rz;
   const horizontal=h<Math.max(w,d)*.4,under=horizontal&&dy>=-.0008&&dy<.0055&&j>=4.5;
   const lateral=rad<.0015&&Math.abs(dy)<.0055;
   if(!under&&!lateral)continue;
   const score=dist+(under?0:.001);
   if(!best||score<best.score)best={i,j,p:q,dist,score,under,lateral,angle};
  }
 }
 return best;
}
export function scanFinger(s,i,desired,rails,toLocal,toWorld){
 for(let a=openAngle;a>=desired-.000001;a-=.025){
  const hit=probeFinger(s,i,Math.max(desired,a),rails,toLocal,toWorld);if(hit)return hit;
 }
 return probeFinger(s,i,desired,rails,toLocal,toWorld);
}
export function graspBudget(hits,mass,gravity){
 const count=hits.length,under=hits.filter(h=>h.under).length;
 const normalPerFinger=count===3?.31:.24,mu=.48;
 const capacity=count*normalPerFinger*mu+under*.24;
 const weight=mass*gravity;
 return {count,under,capacity,weight,valid:count===3?capacity>=weight*.95:count===2?under>0||capacity>=weight:under>0,force:Math.min(.90,capacity)};
}
