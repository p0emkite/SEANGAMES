// Front-plane hit testing: choose the actual viewed compartment before testing key ownership.
export function rayFrontRect(origin,dir,target,maxDistance=2.05){
 const {center,normal,width,height}=target;
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const delta=center.map((v,i)=>v-origin[i]),den=dot(dir,normal);
 if(den>=-1e-5)return null;
 const t=dot(delta,normal)/den;
 if(t<.02||t>maxDistance)return null;
 const p=origin.map((v,i)=>v+dir[i]*t-center[i]),right=[-normal[2],0,normal[0]];
 if(Math.abs(dot(p,right))>width/2||Math.abs(p[1])>height/2)return null;
 return t;
}
export function viewedTarget(origin,dir,targets,maxDistance=2.05){
 let best=null,d=maxDistance+1;
 for(const target of targets){const t=rayFrontRect(origin,dir,target,maxDistance);if(t!==null&&t<d){best=target;d=t}}
 return best;
}
export function actionForTarget(target,owns,hasGame,credits){
 if(!target)return null;
 if(target.cell)return owns(target.cell.number)?{title:String(target.cell.number).padStart(2,"0")+"번 사물함",action:"열쇠로 열기"}:null;
 const m=target.machine;
 return {title:m.name,action:hasGame(m)?credits(m)>0?"플레이":"결제":"확인"};
}
// Bounding sphere occupies at most 34% of the smaller viewport dimension at every aspect.
export function rewardDistance(radius,aspect,fov=.65){const a=Math.max(.1,aspect),half=Math.atan(Math.tan(fov/2)*.34*Math.min(1,a));return Math.max(.22,radius/Math.sin(half))}
export function eyeHeight(current,crouched,dt){const target=crouched?.92:1.62;return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*16))}
