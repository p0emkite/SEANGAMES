import R from "@dimforge/rapier3d-compat";
import {clamp,mix,smoothMotion,fixedAdvance} from "./claw-motion.js";
import {home,tray,guards,bin,segments,parts,recipes,inHole,prongPivot,prongMountY,prongOpen,prongClosed} from "./plush-geometry.js";
let ready;export const initPlushPhysics=()=>ready??=R.init();
const v=(x=0,y=0,z=0)=>({x,y,z}),OPEN=prongOpen,CLOSED=prongClosed;
const groups=(a,b)=>(a<<16)|b,STATIC=1,PRIZE=2,FINGER=4,HUB=8;
const qAxis=(x,y,z,a)=>({x:x*Math.sin(a/2),y:y*Math.sin(a/2),z:z*Math.sin(a/2),w:Math.cos(a/2)});
const qMul=(a,b)=>({x:a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,y:a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,z:a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,w:a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z});
const rotate=(q,p)=>{const a=qMul(qMul(q,{...p,w:0}),{x:-q.x,y:-q.y,z:-q.z,w:q.w});return v(a.x,a.y,a.z)};
const add=(a,b)=>v(a.x+b.x,a.y+b.y,a.z+b.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const collider=(desc,g,mask,friction)=>desc.setCollisionGroups(groups(g,mask)).setFriction(friction).setRestitution(.015);
export function makePlushPhysics(){
 const world=new R.World(v(0,-9.81,0));world.timestep=1/120;world.numSolverIterations=12;
 const fixed=([w,h,d,x,y,z])=>world.createCollider(collider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z),STATIC,PRIZE|FINGER|HUB,.7));
 for(const a of [...tray,...guards,...bin,[.025,.95,.70,-.43,1.17,0],[.025,.95,.70,.43,1.17,0],[.86,.95,.025,0,1.17,-.345],[.86,.95,.025,0,1.17,.345],[.86,.025,.70,0,1.72,0]])fixed(a);
 const hub=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(home.x,home.y,home.z).setCanSleep(false));
 world.createCollider(collider(R.ColliderDesc.cylinder(.05,.05),HUB,STATIC|PRIZE,.5),hub);
 const fingers=[];
 for(let i=0;i<3;i++){
  const theta=i*2*Math.PI/3,rad=v(Math.cos(theta),0,Math.sin(theta)),axis=v(-Math.sin(theta),0,Math.cos(theta)),pivot=v(rad.x*prongPivot,prongMountY,rad.z*prongPivot),yaw=qAxis(0,1,0,-theta),pos=add(hub.translation(),pivot);
  // Same local revolute axis on both bodies; yaw belongs to the collider recipe, not the reference frame.
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setLinearDamping(.35).setAngularDamping(.7).setCanSleep(false).setCcdEnabled(true).setAdditionalSolverIterations(12));
  for(const [a,b] of segments){const A=v(...a),B=v(...b),mid=rotate(yaw,v((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2)),len=Math.hypot(B.x-A.x,B.y-A.y,B.z-A.z),angle=Math.atan2(B.x-A.x,A.y-B.y),q=qMul(yaw,qAxis(0,0,1,angle));world.createCollider(collider(R.ColliderDesc.cuboid(.009,len/2,.014).setTranslation(mid.x,mid.y,mid.z).setRotation(q).setDensity(1500),FINGER,STATIC|PRIZE,1.15).setFrictionCombineRule(R.CoefficientCombineRule.Max),body)}
  const joint=world.createImpulseJoint(R.JointData.revolute(pivot,v(),axis),hub,body,true);joint.setContactsEnabled(false);joint.setLimits(CLOSED-.025,OPEN+.06);joint.configureMotorModel(R.MotorModel.ForceBased);fingers.push({body,joint,rad,axis,pivot,yaw});
 }
 const prizes=[];
 function spawn(i){const recipe=recipes[i%recipes.length],row=Math.floor(i/4),col=i%4,x=-.29+col*.19,z=.075+row*.092,y=.81+row*.17;
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(qAxis(0,1,0,(i%5-2)*.29)).setLinearDamping(.35).setAngularDamping(.65).setCcdEnabled(true)),volume=parts.reduce((n,p)=>n+4*Math.PI/3*(p[3]*recipe.scale)**3,0);
  for(const [px,py,pz,r] of parts)world.createCollider(collider(R.ColliderDesc.ball(r*recipe.scale).setTranslation(px*recipe.scale,py*recipe.scale,pz*recipe.scale).setDensity(recipe.mass/volume),PRIZE,STATIC|PRIZE|FINGER|HUB,.78),body);
  return {id:i,recipe,body,active:true,entered:false,previousY:y};
 }
 for(let i=0;i<12;i++)prizes.push(spawn(i));
 const s={world,hub,fingers,prizes,spawn,phase:"idle",time:0,credits:0,attempts:0,won:[],collected:0,notice:"",accumulator:0,x:home.x,y:home.y,z:home.z,inputX:0,inputZ:0,peakJointError:0,peakProngAngle:0,blocked:false};
 for(let i=0;i<300;i++)tick(s,1/120,false);s.time=0;return s;
}
export function buyPlush(s,n){if(![1,3,6,12].includes(n))return false;s.credits+=n;return true}
export function startPlush(s){if(s.phase!=="idle"||s.credits<1||!s.prizes.some(p=>p.active))return false;s.credits--;s.attempts++;s.notice="";s.blocked=false;for(const p of s.prizes)if(p.active){p.entered=false;p.previousY=p.body.translation().y} s.from={x:s.x,y:s.y,z:s.z};s.lowY=.89;
 for(const p of s.prizes){if(!p.active)continue;const q=p.body.translation();if(Math.hypot(q.x-s.x,q.z-s.z)<.12)s.lowY=Math.max(s.lowY,Math.min(1.18,q.y+.12))}
 next(s,"descend");return true}
function next(s,p){s.phase=p;s.time=0}
function motor(f,target,torque){f.joint.configureMotorPosition(target,2.4,.075);f.joint.setMotorMaxForce(torque)}
export function jointError(s,f){return dist(f.body.translation(),add(s.hub.translation(),f.pivot))}
export function fingerAngle(f){const p=rotate(f.body.rotation(),v(0,-1,0));return Math.atan2(p.x*f.rad.x+p.z*f.rad.z,-p.y)}
function tick(s,dt,score=true){
 s.time+=dt;let target=OPEN,torque=.13;const t=d=>smoothMotion(s.time/d);
 switch(s.phase){
 case "idle":if(s.credits>0){s.x=clamp(s.x+s.inputX*dt*.30,-.26,.26);s.z=clamp(s.z+s.inputZ*dt*.30,-.19,.19)}break;
 case "descend":s.y=mix(s.from.y,s.lowY,t(1.4));if(s.time>=1.4||s.blocked){s.lowY=s.y;next(s,"grip")}break;
 case "grip":target=mix(OPEN,CLOSED,t(.72));torque=.10;if(s.time>=.94){s.liftY=s.y;next(s,"lift")}break;
 case "lift":target=CLOSED;torque=.078;s.y=mix(s.liftY,home.y,t(1.6));if(s.time>=1.6){s.from={x:s.x,z:s.z};next(s,"transfer")}break;
 case "transfer":target=CLOSED;torque=.067;s.x=mix(s.from.x,home.x,t(1.35));s.z=mix(s.from.z,home.z,t(1.35));if(s.time>=1.35)next(s,"release");break;
 case "release":target=mix(CLOSED,OPEN,t(.55));torque=.13;if(s.time>=.85)next(s,"settle");break;
 case "settle":if(s.time>=1.55){if(!s.notice)s.notice="아쉽게 놓쳤어요.";next(s,"idle")}break;
 }
 s.hub.setNextKinematicTranslation(v(s.x,s.y,s.z));for(const f of s.fingers)motor(f,target,torque);s.world.step();
 for(const f of s.fingers){const error=jointError(s,f),angle=fingerAngle(f);s.peakJointError=Math.max(s.peakJointError,error);s.peakProngAngle=Math.max(s.peakProngAngle,Math.abs(angle));if(s.phase==="descend"&&(error>.008||angle<OPEN-.20))s.blocked=true;
  if(error>.025||!Number.isFinite(error+angle)){const a=Number.isFinite(angle)?clamp(angle,CLOSED,OPEN):target,p=add(s.hub.translation(),f.pivot);f.body.setTranslation(p,true);f.body.setRotation(qAxis(f.axis.x,0,f.axis.z,a),true);f.body.setLinvel(v(),true);f.body.setAngvel(v(),true)}
 }
 for(const p of s.prizes){if(!p.active)continue;const q=p.body.translation();if(score&&s.phase!=="idle"&&p.previousY>=.71&&q.y<.71&&inHole(q.x,q.z))p.entered=true;if(q.y>=.73)p.entered=false;p.previousY=q.y;if(score&&p.entered&&q.y<.48&&inHole(q.x,q.z)){p.active=false;s.world.removeRigidBody(p.body);s.won.push(p.id);s.collected++;s.notice=p.recipe.name+" 획득!"}}
}
export function updatePlush(s,dt,x=0,z=0){s.inputX=clamp(Number.isFinite(x)?x:0,-1,1);s.inputZ=clamp(Number.isFinite(z)?z:0,-1,1);fixedAdvance(s,dt,h=>tick(s,h));if(s.phase==="idle"&&!s.prizes.some(p=>p.active)){for(let i=0;i<s.prizes.length;i++)s.prizes[i]=s.spawn(i);s.notice+=" · 경품 보충"}}
