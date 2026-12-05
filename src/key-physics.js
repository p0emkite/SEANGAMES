import {World,Body,Box,Sphere,Vec3,PointToPointConstraint,SAPBroadphase} from "cannon-es";
import {cabinetScale} from "./play-view.js";
import {cageBars,cageScale,chute,home,bounds,guards,tray} from "./cage-geometry.js";
export {chute,home,bounds};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const vec=(x=0,y=0,z=0)=>new Vec3(x,y,z);
const bars=cageBars().map(a=>a.map(v=>v*cageScale));
export const packages=[{count:1,price:1000},{count:3,price:3000},{count:6,price:5000},{count:12,price:10000}];
export function purchase(s,count){if(!packages.some(p=>p.count===count))return false;s.credits+=count;return true}
export function makePhysics(numbers){
 const world=new World({gravity:vec(0,-9.81/cabinetScale,0),allowSleep:true});world.broadphase=new SAPBroadphase(world);world.solver.iterations=18;world.solver.tolerance=.001;world.defaultContactMaterial.friction=.40;world.defaultContactMaterial.restitution=.025;world.defaultContactMaterial.contactEquationStiffness=1e6;world.defaultContactMaterial.contactEquationRelaxation=4;
 function solid([w,h,d,x,y,z]){const b=new Body({mass:0,shape:new Box(vec(w/2,h/2,d/2)),position:vec(x,y,z)});world.addBody(b)}
 for(const a of [...tray,...guards,[.025,.85,.68,-.423,1.10,0],[.025,.85,.68,.423,1.10,0],[.84,.85,.025,0,1.10,.335],[.84,.85,.025,0,1.10,-.345],[.20,.23,.015,chute.x,.56,-.34],[.015,.23,.20,-.38,.56,chute.z],[.015,.23,.20,-.19,.56,chute.z]])solid(a);
 const cages=numbers.map((number,i)=>{
  const row=Math.floor(i/5)%4,col=i%5,stack=i>=20;
  const x=(col-2)*.137+(stack?.008:0),z=-.065+row*.104+(stack?.006:0);
  const b=new Body({mass:.055,position:vec(x,.755+(stack?.077:0),z),linearDamping:.12,angularDamping:.20,allowSleep:true,sleepSpeedLimit:.035,sleepTimeLimit:.5});
  b.quaternion.setFromEuler(stack?.13:0,(i%5-2)*.14,stack?.16:0);
  // Each plastic bar is an actual collider; the eraser and attached metal key have separate shapes.
  for(const [w,h,d,x,y,z] of bars)b.addShape(new Box(vec(w/2,h/2,d/2)),vec(x,y,z));
  b.addShape(new Box(vec(.065*cageScale/2,.033*cageScale/2,.055*cageScale/2)),vec(0,-.021*cageScale,0));
  b.addShape(new Box(vec(.010,.004,.016)),vec(.039,-.010,0));
  b.addShape(new Box(vec(.020,.003,.005)),vec(.058,-.010,0));
  world.addBody(b);return {number,body:b,active:true};
 });
 const fingers=Array.from({length:3},()=>{const b=new Body({mass:0,type:Body.KINEMATIC,shape:new Sphere(.007),collisionFilterGroup:2,collisionFilterMask:1});world.addBody(b);return b});
 const s={world,cages,fingers,phase:"idle",time:0,x:home.x,y:home.y,z:home.z,grip:0,credits:0,won:[],notice:"",hook:null,attempts:0,accumulator:0};
 // Only the active cabinet runs full simulation; initial settling is performed on entry.
 moveFingers(s,1/120,true);return s;
}
export function fingerTip(s,i){
 const theta=i*Math.PI*2/3,angle=.48-s.grip*.92;
 const x=.027+.018*Math.cos(angle)+.125*Math.sin(angle),y=-.035+.018*Math.sin(angle)-.125*Math.cos(angle);
 return vec(s.x+Math.cos(theta)*x*.60,s.y+y*.60,s.z-Math.sin(theta)*x*.60);
}
function moveFingers(s,dt,instant=false){
 for(let i=0;i<3;i++){const b=s.fingers[i],target=fingerTip(s,i);if(instant){b.position.copy(target);b.velocity.setZero()}else{target.vsub(b.position,b.velocity);b.velocity.scale(1/Math.max(dt,1/120),b.velocity);if(b.velocity.length()>4)b.velocity.scale(4/b.velocity.length(),b.velocity)}b.aabbNeedsUpdate=true;b.wakeUp()}
}
export function aim(s,x,z,dt){if(s.phase!=="idle")return;s.x=clamp(s.x+x*dt*.30,-bounds.x,bounds.x);s.z=clamp(s.z+z*dt*.30,-bounds.z,bounds.z)}
export function start(s){
 if(s.phase!=="idle"||s.credits<=0||!s.cages.some(c=>c.active))return false;
 s.credits--;s.attempts++;s.notice="";s.fromX=s.x;s.fromZ=s.z;s.phase="descend";s.time=0;
 let top=.747;for(const c of s.cages){const p=c.body.position;if(c.active&&Math.hypot(p.x-s.x,p.z-s.z)<.075)top=Math.max(top,p.y+.030)}
 s.grabY=clamp(top+.075,.812,1.15);return true;
}
function next(s,p){s.phase=p;s.time=0}
function unhook(s){if(s.hook){s.world.removeConstraint(s.hook.constraint);s.hook=null}}
function tryHook(s){
 let best=null;
 for(let i=0;i<3;i++){
  const tip=fingerTip(s,i);
  for(const c of s.cages){
   if(!c.active)continue;const local=c.body.pointToLocalFrame(tip);
   // Nearest point on a real lattice bar, or the external key shank.
   for(const [w,h,d,x,y,z] of [...bars,[.04,.008,.010,.052,-.010,0]]){
    const p=vec(clamp(local.x,x-w/2,x+w/2),clamp(local.y,y-h/2,y+h/2),clamp(local.z,z-d/2,z+d/2));
    const dist=p.distanceTo(local);
    if(dist<.018&&(!best||dist<best.dist))best={c,i,p,dist};
   }
  }
 }
 if(best){const finger=s.fingers[best.i],constraint=new PointToPointConstraint(best.c.body,best.p,finger,vec(),best.dist<.008?2.8:1.5);constraint.collideConnected=false;s.world.addConstraint(constraint);best.c.body.wakeUp();s.hook={...best,constraint}}
}
function substep(s,dt){
s.time+=dt;const t=d=>Math.min(1,s.time/d);
 if(s.phase==="descend"){s.y=mix(home.y,s.grabY,t(.85));s.grip=0;if(t(.85)===1)next(s,"grip")}
 else if(s.phase==="grip"){s.grip=t(.5);if(!s.hook&&s.grip>.30)tryHook(s);if(t(.5)===1)next(s,"lift")}
 else if(s.phase==="lift"){s.y=mix(s.grabY,home.y,t(1.15));if(t(1.15)===1)next(s,"transfer")}
 else if(s.phase==="transfer"){s.x=mix(s.fromX,chute.x,t(1.10));s.z=mix(s.fromZ,chute.z,t(1.10));if(t(1.10)===1)next(s,"release")}
 else if(s.phase==="release"){s.grip=1-t(.3);if(s.time>.10)unhook(s);if(t(.95)===1)next(s,"return")}
 else if(s.phase==="return"){s.x=mix(chute.x,home.x,t(.75));s.z=mix(chute.z,home.z,t(.75));if(t(.75)===1){if(!s.notice)s.notice="아쉽게 놓쳤어요.";next(s,"idle")}}
 moveFingers(s,dt);s.world.step(dt);
 // Remove numerical energy spikes from compound contacts, not ordinary gravity-driven motion.
 for(const c of s.cages){if(!c.active)continue;const b=c.body,v=b.velocity,w=b.angularVelocity;if(v.length()>5)v.scale(5/v.length(),v);if(w.length()>25)w.scale(25/w.length(),w)}
 if(s.hook){const h=s.hook,point=h.c.body.pointToWorldFrame(h.p),tip=s.fingers[h.i].position;if(point.distanceTo(tip)>.026){unhook(s);s.notice="망이 미끄러졌어요."}}
 for(const c of s.cages){if(!c.active)continue;const p=c.body.position;
  // Prize counts only when its physical body actually falls below the tray in the chute.
  if(p.y<.60&&Math.abs(p.x-chute.x)<.105&&Math.abs(p.z-chute.z)<.112){
   if(s.hook?.c===c)unhook(s);c.active=false;s.world.removeBody(c.body);s.won.push(c.number);s.notice=String(c.number).padStart(2,"0")+"번 열쇠 획득!";
  }else if(p.y<.35||Math.abs(p.x)>.60||Math.abs(p.z)>.55||!Number.isFinite(p.y)){
   if(s.hook?.c===c)unhook(s);const slots=[];for(let z=-.04;z<=.27;z+=.10)for(let x=-.30;x<=.30;x+=.12)slots.push([x,z]);
   slots.sort((a,b)=>s.cages.filter(q=>q!==c&&q.active&&Math.hypot(q.body.position.x-a[0],q.body.position.z-a[1])<.10).length-s.cages.filter(q=>q!==c&&q.active&&Math.hypot(q.body.position.x-b[0],q.body.position.z-b[1])<.10).length);
   const [x,z]=slots[0];let y=.75;for(const q of s.cages)if(q!==c&&q.active&&Math.hypot(q.body.position.x-x,q.body.position.z-z)<.09)y=Math.max(y,q.body.position.y+.075);
   c.body.position.set(x,y,z);c.body.velocity.setZero();c.body.angularVelocity.setZero();c.body.quaternion.set(0,0,0,1);c.body.aabbNeedsUpdate=true;c.body.wakeUp();
  }
 }
}

// Fixed 120 Hz substeps synchronize kinematic fingers with each physics solve.
export function step(s,dt){s.accumulator+=clamp(dt,0,.05);let n=0;while(s.accumulator+1e-9>=1/120&&n++<6){substep(s,1/120);s.accumulator=Math.max(0,s.accumulator-1/120)}}
