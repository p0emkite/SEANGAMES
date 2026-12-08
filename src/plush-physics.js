import {World,Body,Box,Sphere,Vec3,Quaternion,Material,ContactMaterial,SAPBroadphase,HingeConstraint} from "cannon-es";
import {clamp,mix,smoothMotion,fixedAdvance} from "./claw-motion.js";
import {home,tray,guards,bin,segments,parts,recipes,inHole} from "./plush-geometry.js";
const v=(x=0,y=0,z=0)=>new Vec3(x,y,z),OPEN=.66,CLOSED=-.43;
const STATIC=1,PRIZE=2,FINGER=4,HUB=8;
export function makePlushPhysics(){
 const world=new World({gravity:v(0,-9.81,0),allowSleep:true});
 world.broadphase=new SAPBroadphase(world);world.solver.iterations=32;world.solver.tolerance=.0005;
 const floor=new Material("plush floor"),toy=new Material("plush cloth"),steel=new Material("plush steel");
 for(const [a,b,friction] of [[floor,toy,.78],[toy,toy,.67],[steel,toy,1],[steel,floor,.35]])world.addContactMaterial(new ContactMaterial(a,b,{friction,restitution:.015,contactEquationStiffness:1.2e5,contactEquationRelaxation:6,frictionEquationStiffness:8e4,frictionEquationRelaxation:5}));
 function fixed([w,h,d,x,y,z]){world.addBody(new Body({mass:0,material:floor,shape:new Box(v(w/2,h/2,d/2)),position:v(x,y,z),collisionFilterGroup:STATIC,collisionFilterMask:PRIZE|FINGER|HUB}))}
 for(const a of [...tray,...guards,...bin,[.025,.95,.70,-.43,1.17,0],[.025,.95,.70,.43,1.17,0],[.86,.95,.025,0,1.17,-.345],[.86,.95,.025,0,1.17,.345]])fixed(a);
 const hub=new Body({mass:0,type:Body.KINEMATIC,position:v(home.x,home.y,home.z),collisionFilterGroup:HUB,collisionFilterMask:STATIC|PRIZE,material:steel,shape:new Sphere(.05)});world.addBody(hub);
 const fingers=[];
 for(let i=0;i<3;i++){
  const theta=i*2*Math.PI/3,rad=v(Math.cos(theta),0,Math.sin(theta)),axis=v(-Math.sin(theta),0,Math.cos(theta)),pivot=v(rad.x*.052,-.025,rad.z*.052);
  const yaw=new Quaternion();yaw.setFromAxisAngle(v(0,1,0),-theta);const bend=new Quaternion();bend.setFromAxisAngle(v(0,0,1),OPEN);
  const b=new Body({mass:.055,material:steel,position:hub.position.vadd(pivot),quaternion:yaw.mult(bend),linearDamping:.12,angularDamping:.45,allowSleep:false,collisionFilterGroup:FINGER,collisionFilterMask:STATIC|PRIZE});
  for(const [a,c] of segments){const A=v(...a),C=v(...c),d=C.vsub(A),q=new Quaternion();q.setFromVectors(v(0,1,0),d.unit());b.addShape(new Box(v(.010,d.length()/2,.013)),A.vadd(C).scale(.5),q)}
  world.addBody(b);const joint=new HingeConstraint(hub,b,{pivotA:pivot,pivotB:v(),axisA:axis,axisB:v(0,0,1),maxForce:30,collideConnected:false});world.addConstraint(joint);joint.enableMotor();joint.setMotorMaxForce(.055/120);fingers.push({body:b,joint,rad,axis});
 }
 const prizes=[];
 for(let i=0;i<12;i++){
  const recipe=recipes[i%recipes.length],row=Math.floor(i/4),col=i%4,x=-.30+col*.20,z=.085+row*.09,y=.79+row*.16;
  const b=new Body({mass:recipe.mass,material:toy,position:v(x,y,z),linearDamping:.25,angularDamping:.55,allowSleep:true,sleepSpeedLimit:.07,sleepTimeLimit:.5,collisionFilterGroup:PRIZE,collisionFilterMask:STATIC|PRIZE|FINGER|HUB});
  b.quaternion.setFromEuler(0,(i%5-2)*.29,((i%3)-1)*.28);
  for(const [px,py,pz,r] of parts)b.addShape(new Sphere(r*recipe.scale),v(px*recipe.scale,py*recipe.scale,pz*recipe.scale));world.addBody(b);prizes.push({id:i,recipe,body:b,active:true,spawn:b.position.clone(),spawnRotation:b.quaternion.clone(),entered:false,previousY:b.position.y});
 }
 const s={world,hub,fingers,prizes,phase:"idle",time:0,credits:0,attempts:0,won:[],collected:0,notice:"",accumulator:0,x:home.x,y:home.y,z:home.z,inputX:0,inputZ:0};
 for(let i=0;i<240;i++)tick(s,1/120,false);s.time=0;return s;
}
export function buyPlush(s,n){if(![1,3,6,12].includes(n)||!s.prizes.some(p=>p.active))return false;s.credits+=n;return true}
export function startPlush(s){if(s.phase!=="idle"||s.credits<1||!s.prizes.some(p=>p.active))return false;s.credits--;s.attempts++;s.notice="";for(const p of s.prizes){p.entered=false;p.previousY=p.body.position.y}s.from={x:s.x,y:s.y,z:s.z};next(s,"descend");return true}
function next(s,p){s.phase=p;s.time=0}
function motor(f,target,torque){const down=f.body.quaternion.vmult(v(0,-1,0)),angle=Math.atan2(down.dot(f.rad),-down.y),omega=f.body.angularVelocity.dot(f.axis);
 // Hinge motor equation uses angular velocity A minus B; limit motor force and speed.
 const stop=angle>OPEN+.10||angle<CLOSED-.12;const speed=clamp((target-angle)*13-omega*.65,-5,5);if(stop)torque=Math.max(torque,.10);f.joint.setMotorSpeed(-speed);f.joint.setMotorMaxForce(torque/120)}
function tick(s,dt,score=true){
 s.time+=dt;let target=OPEN,torque=.06;const t=d=>smoothMotion(s.time/d);
 switch(s.phase){
 case "idle":if(s.credits>0){s.x=clamp(s.x+s.inputX*dt*.37,-.29,.29);s.z=clamp(s.z+s.inputZ*dt*.37,-.22,.22)}break;
 case "descend":s.y=mix(s.from.y,.925,t(1.25));if(s.time>=1.25)next(s,"grip");break;
 case "grip":target=mix(OPEN,CLOSED,t(.65));torque=.055;if(s.time>=.85){s.liftY=s.y;next(s,"lift")}break;
 case "lift":target=CLOSED;torque=.047;s.y=mix(s.liftY,home.y,t(1.4));if(s.time>=1.4){s.from={x:s.x,z:s.z};next(s,"transfer")}break;
 case "transfer":target=CLOSED;torque=.041;s.x=mix(s.from.x,home.x,t(1.2));s.z=mix(s.from.z,home.z,t(1.2));if(s.time>=1.2)next(s,"release");break;
 case "release":target=mix(CLOSED,OPEN,t(.45));torque=.06;if(s.time>=.7)next(s,"settle");break;
 case "settle":if(s.time>=1.45){if(!s.notice)s.notice="아쉽게 놓쳤어요.";next(s,"idle")}break;
 }
 const delta=v(s.x,s.y,s.z).vsub(s.hub.position);s.hub.velocity.copy(delta.scale(1/dt));for(const f of s.fingers)motor(f,target,torque);s.world.step(dt);
 for(const p of s.prizes){if(!p.active)continue;const q=p.body.position;
  // Arm on crossing the tray plane inside the actual hole; award once deep in the shaft.
  if(score&&s.phase!=="idle"&&p.previousY>=.71&&q.y<.71&&inHole(q.x,q.z))p.entered=true;
  if(q.y>=.73)p.entered=false;p.previousY=q.y;
  if(score&&p.entered&&q.y<.48&&inHole(q.x,q.z)){p.active=false;s.world.removeBody(p.body);s.won.push(p.id);s.collected++;s.notice=p.recipe.name+" 획득!"}}
}
export function updatePlush(s,dt,x=0,z=0){s.inputX=clamp(Number.isFinite(x)?x:0,-1,1);s.inputZ=clamp(Number.isFinite(z)?z:0,-1,1);fixedAdvance(s,dt,h=>tick(s,h));if(s.phase==="idle"&&!s.prizes.some(p=>p.active)){for(const p of s.prizes){p.body.position.copy(p.spawn);p.body.quaternion.copy(p.spawnRotation);p.body.velocity.setZero();p.body.angularVelocity.setZero();p.body.aabbNeedsUpdate=true;p.entered=false;p.previousY=p.spawn.y;p.active=true;s.world.addBody(p.body);p.body.wakeUp()}s.notice+=" · 경품 보충"}}
