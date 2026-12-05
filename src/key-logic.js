// Deterministic first-pass kinematic grab simulation; independent of rendering.
export const bounds={x:.335,z:.255};
export const home={x:0,z:0,y:1.42};
export const chute={x:-.30,z:-.24};
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export function newRound(numbers){
 const positions=[[-.22,.02],[0,.02],[.22,.02],[-.22,.21],[0,.21],[.22,.21]];
 return {phase:"idle",time:0,x:home.x,z:home.z,y:home.y,grip:0,held:null,target:null,quality:0,attempts:0,won:null,notice:"",cages:numbers.map((number,i)=>({number,x:positions[i][0],z:positions[i][1],y:.767,active:true,angle:(i%3-1)*.17}))};
}
export function aim(s,x,z,dt){
 if(s.phase!=="idle")return;
 s.x=clamp(s.x+x*dt*.32,-bounds.x,bounds.x);s.z=clamp(s.z+z*dt*.32,-bounds.z,bounds.z);
}
export function start(s){
 if(s.phase!=="idle"||!s.cages.some(c=>c.active))return false;
 s.attempts++;s.won=null;s.notice="";s.target=null;s.held=null;s.quality=0;s.phase="descend";s.time=0;s.fromX=s.x;s.fromZ=s.z;return true;
}
function next(s,phase){s.phase=phase;s.time=0}
function nearest(s){
 let d=Infinity,target=null;for(const c of s.cages){if(!c.active)continue;const dist=Math.hypot(c.x-s.x,c.z-s.z);if(dist<d){d=dist;target=c}}
 return {d,target};
}
export function advance(s,dt){
 if(s.phase==="idle")return;
 s.time+=Math.max(0,Math.min(.05,dt));
 const progress=d=>Math.min(1,s.time/d);
 if(s.phase==="descend"){
  const t=progress(.78);s.y=mix(home.y,.905,t);s.grip=0;
  if(t===1){const {d,target}=nearest(s);s.target=d<=.108?target:null;s.quality=d<=.063?2:d<=.108?1:0;next(s,"grip")}
 }else if(s.phase==="grip"){
  const t=progress(.42);s.grip=t;if(t===1){if(s.target)s.held=s.target;next(s,"lift")}
 }else if(s.phase==="lift"){
  const t=progress(.9);s.y=mix(.905,home.y,t);
  if(s.held){const c=s.held;c.y=s.y-.138;
   if(s.quality===1&&t>.42){s.fallFrom=c.y;s.fallTarget=c;s.held=null;s.notice="상자가 미끄러졌어요."}}
  if(s.fallTarget){const c=s.fallTarget;c.y=Math.max(.767,s.fallFrom-4.8*Math.pow(Math.max(0,s.time-.38),2));if(c.y<=.767){c.angle+=.18;c.z=clamp(c.z+.014,-.15,.24);s.fallTarget=null}}
  if(t===1){if(s.fallTarget){s.fallTarget.y=.767;s.fallTarget=null}next(s,"transfer")}
 }else if(s.phase==="transfer"){
  const t=progress(.95);s.x=mix(s.fromX,chute.x,t);s.z=mix(s.fromZ,chute.z,t);
  if(s.held){s.held.x=s.x;s.held.z=s.z;s.held.y=s.y-.138}
  if(t===1)next(s,"release")
 }else if(s.phase==="release"){
  const t=progress(.65);s.grip=1-Math.min(1,t*3);
  if(s.held){s.held.y=home.y-.138-1.05*t*t}
  if(t===1){
   if(s.held){s.held.active=false;s.won=s.held.number;s.notice=String(s.won).padStart(2,"0")+"번 열쇠 획득!";s.held=null}
   else if(!s.notice)s.notice="아쉽게 놓쳤어요.";
   next(s,"return")
  }
 }else if(s.phase==="return"){
  const t=progress(.7);s.x=mix(chute.x,home.x,t);s.z=mix(chute.z,home.z,t);s.y=home.y;
  if(t===1)next(s,"idle")
 }
}
