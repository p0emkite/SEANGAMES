import {World,Body,Box,Sphere,Vec3,SAPBroadphase,Material,ContactMaterial} from "cannon-es";
import {curve,fingerPoint,openAngle,closedAngle} from "./claw-geometry.js";
import {cabinetScale} from "./play-view.js";
import {cageBars,cageScale,chute,home,bounds,guards,tray,eraserSpec,keySpecs,cageMass} from "./cage-geometry.js";
export {chute,home,bounds};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const vec=(x=0,y=0,z=0)=>new Vec3(x,y,z);
const bars=cageBars().map(a=>a.map(v=>v*cageScale));
export const packages=[{count:1,price:1000},{count:3,price:3000},{count:6,price:5000},{count:12,price:10000}];
export function purchase(s,count){if(!packages.some(p=>p.count===count))return false;s.credits+=count;return true}
export function makePhysics(numbers){
 const world=new World({gravity:vec(0,-9.81/cabinetScale,0),allowSleep:true});world.broadphase=new SAPBroadphase(world);world.solver.iterations=30;world.solver.tolerance=.0005;world.defaultContactMaterial.friction=.43;world.defaultContactMaterial.restitution=.008;world.defaultContactMaterial.contactEquationStiffness=2e5;world.defaultContactMaterial.contactEquationRelaxation=8;world.defaultContactMaterial.frictionEquationStiffness=1e5;world.defaultContactMaterial.frictionEquationRelaxation=6;
 const plastic=new Material("plastic"),steel=new Material("steel"),deck=new Material("deck");
 world.addContactMaterial(new ContactMaterial(plastic,plastic,{friction:.35,restitution:0,contactEquationStiffness:3e5,contactEquationRelaxation:6}));
 world.addContactMaterial(new ContactMaterial(plastic,deck,{friction:.48,restitution:0,contactEquationStiffness:3e5,contactEquationRelaxation:6}));
 world.addContactMaterial(new ContactMaterial(plastic,steel,{friction:.42,restitution:0,contactEquationStiffness:2e5,contactEquationRelaxation:7}));
 function solid([w,h,d,x,y,z]){const b=new Body({mass:0,material:deck,shape:new Box(vec(w/2,h/2,d/2)),position:vec(x,y,z)});world.addBody(b)}
 for(const a of [...tray,...guards,[.025,.85,.68,-.423,1.10,0],[.025,.85,.68,.423,1.10,0],[.84,.85,.025,0,1.10,.335],[.84,.85,.025,0,1.10,-.345],[.20,.27,.015,chute.x,.575,-.333],[.20,.27,.015,chute.x,.575,-.110],[.015,.27,.23,-.377,.575,-.221],[.015,.27,.23,-.177,.575,-.221]])solid(a);
 const cages=numbers.map((number,i)=>{
  const row=Math.floor(i/5)%4,col=i%5,stack=i>=20;
  const x=(col-2)*.137+(stack?.008:0),z=-.065+row*.104+(stack?.006:0);
  const b=new Body({mass:cageMass(number),material:plastic,position:vec(x,.755+(stack?.077:0),z),linearDamping:.22,angularDamping:.62,allowSleep:true,sleepSpeedLimit:.12,sleepTimeLimit:.45});
  b.quaternion.setFromEuler(stack?.13:0,(i%5-2)*.14,stack?.16:0);
  // Each plastic bar is an actual collider; the eraser and attached metal key have separate shapes.
  b.addShape(new Box(vec(.0315,.0315,.0315)));
  for(const [w,h,d,x,y,z] of keySpecs)b.addShape(new Box(vec(w*cageScale/2,h*cageScale/2,d*cageScale/2)),vec(x*cageScale,y*cageScale,z*cageScale));
  world.addBody(b);return {number,body:b,active:true,lastSafe:b.position.clone(),lastRotation:b.quaternion.clone(),quiet:0};
 });
 const fingers=Array.from({length:3},(_,i)=>Array.from({length:curve.length-2},(_,j)=>{const b=new Body({mass:0,type:Body.KINEMATIC,material:steel,shape:new Sphere(.0045),collisionFilterGroup:2,collisionFilterMask:1});world.addBody(b);return b}));
 const s={world,cages,fingers,phase:"idle",time:0,x:home.x,y:home.y,z:home.z,grip:0,credits:0,won:[],notice:"",hook:null,attempts:0,accumulator:0,gripTried:false,angles:[openAngle,openAngle,openAngle],contacts:[],settled:false};
 // Only the active cabinet runs full simulation; initial settling is performed on entry.
 moveFingers(s,1/120,true);return s;
}
export function fingerTip(s,i){return vec(...fingerPoint(s,i,curve.length-1))}
function moveFingers(s,dt,instant=false){
 const active=s.phase==="descend"||s.phase==="grip"||s.phase==="lift";
 for(let i=0;i<3;i++)for(let j=0;j<s.fingers[i].length;j++){
  const b=s.fingers[i][j],target=vec(...fingerPoint(s,i,j+2));
  if(instant||!active){b.position.copy(target);b.velocity.setZero()}else{
   target.vsub(b.position,b.velocity);b.velocity.scale(1/dt,b.velocity);
   if(b.velocity.length()>1.8)b.velocity.scale(1.8/b.velocity.length(),b.velocity);
  }
  b.collisionFilterMask=active?1:0;b.collisionResponse=active;b.aabbNeedsUpdate=true;
 }
}
export function aim(s,x,z,dt){if(s.phase!=="idle")return;s.x=clamp(s.x+x*dt*.30,-bounds.x,bounds.x);s.z=clamp(s.z+z*dt*.30,-bounds.z,bounds.z)}
export function start(s){
 if(s.phase!=="idle"||s.credits<=0||!s.cages.some(c=>c.active))return false;
 s.credits--;s.attempts++;s.gripTried=false;s.contacts=[];s.angles.fill(openAngle);s.notice="";s.fromX=s.x;s.fromZ=s.z;s.phase="descend";s.time=0;
 let top=.747;for(const c of s.cages){const p=c.body.position;if(c.active&&Math.hypot(p.x-s.x,p.z-s.z)<.075)top=Math.max(top,p.y+.030)}
 s.grabY=clamp(top+.034,.785,1.15);return true;
}
function next(s,p){s.phase=p;s.time=0}
function unhook(s){if(s.hook){s.hook.c.body.collisionFilterGroup=1;s.hook=null}}
function contactCandidates(s){
 const candidates=[];
 for(let i=0;i<3;i++)for(const c of s.cages){
  if(!c.active)continue;
  let best=null;
  for(let j=3;j<curve.length;j++){
   const tip=vec(...fingerPoint(s,i,j)),local=c.body.pointToLocalFrame(tip);
   for(const [w,h,d,x,y,z] of bars){
    const q=vec(clamp(local.x,x-w/2,x+w/2),clamp(local.y,y-h/2,y+h/2),clamp(local.z,z-d/2,z+d/2));
    const dist=q.distanceTo(local),point=c.body.pointToWorldFrame(q);
    // The curved inner part must approach a bar from below or alongside it, never from above.
    if(dist>.012||tip.y>point.y+.006)continue;
    const score=dist+Math.max(0,tip.y-point.y)*.7;
    if(!best||score<best.score)best={c,i,j,p:q,dist,score};
   }
  }
  if(best)candidates.push(best);
 }
 return candidates;
}
function tryHook(s){
 const candidates=contactCandidates(s);
 for(const hit of candidates){
  const old=s.contacts.find(q=>q.c===hit.c&&q.i===hit.i);
  if(!old||hit.score<old.score){if(old)s.contacts.splice(s.contacts.indexOf(old),1);s.contacts.push(hit)}
 }
 if(s.hook||!candidates.length)return;
 // A true one-finger undercut or a two-finger grasp; use current contact, not a stale remembered one.
 const sorted=candidates.sort((a,b)=>a.score-b.score);
 const best=sorted[0],supports=candidates.filter(q=>q.c===best.c).length;
 const tip=vec(...fingerPoint(s,best.i,best.j)),body=best.c.body,point=body.pointToWorldFrame(best.p);
 if(supports<2&&tip.y>point.y+.0015)return;
 s.hook={...best,supports,offset:point.vsub(tip),overload:0};
 body.collisionFilterGroup=4;body.wakeUp();
}
function applyGrip(s,dt){
 const h=s.hook;if(!h)return;
 const b=h.c.body,point=b.pointToWorldFrame(h.p),relative=point.vsub(b.position),target=vec(...fingerPoint(s,h.i,h.j)).vadd(h.offset);
 const error=target.vsub(point),velocity=b.getVelocityAtWorldPoint(point,vec()),fingerVelocity=s.fingers[h.i][h.j-2].velocity;
 const force=error.scale(34).vadd(fingerVelocity.vsub(velocity).scale(.37));
 // Gravity compensation removes the excessive steady-state lag of a weak spring.
 force.y+=b.mass*9.81/cabinetScale;
 const limit=h.supports>=2?.65:.43,mag=force.length();
 h.overload=mag>limit?h.overload+dt:Math.max(0,h.overload-dt*2);
 if(error.length()>.042||h.overload>.22){unhook(s);s.gripTried=true;s.notice="망이 미끄러졌어요.";return}
 if(mag>limit)force.scale(limit/mag,force);
 b.wakeUp();b.applyForce(force,relative);
}
const smooth=t=>t*t*(3-2*t);
function substep(s,dt){
s.time+=dt;const t=d=>Math.min(1,s.time/d);
 if(s.phase==="descend"){s.y=mix(home.y,s.grabY,smooth(t(.85)));s.grip=0;if(t(.85)===1)next(s,"grip")}
 else if(s.phase==="grip"){s.grip=t(.5);for(let i=0;i<3;i++){const target=openAngle+(closedAngle-openAngle)*s.grip;if(!s.hook||s.hook.i!==i)s.angles[i]=target;}if(!s.gripTried&&s.grip>.12)tryHook(s);if(t(.5)===1){s.gripTried=true;next(s,"lift")}}
 else if(s.phase==="lift"){s.y=mix(s.grabY,home.y,smooth(t(1.15)));if(t(1.15)===1)next(s,"transfer")}
 else if(s.phase==="transfer"){s.x=mix(s.fromX,chute.x,smooth(t(1.10)));s.z=mix(s.fromZ,chute.z,smooth(t(1.10)));if(t(1.10)===1)next(s,"release")}
 else if(s.phase==="release"){if(s.time<.16){s.grip=1}else{if(s.hook)unhook(s);s.grip=1-Math.min(1,(s.time-.16)/.30);s.angles.fill(openAngle+(closedAngle-openAngle)*s.grip)}if(t(1.20)===1)next(s,"return")}
 else if(s.phase==="return"){s.x=mix(chute.x,home.x,t(.75));s.z=mix(chute.z,home.z,t(.75));if(t(.75)===1){s.angles.fill(openAngle);if(!s.notice)s.notice="아쉽게 놓쳤어요.";next(s,"idle")}}
 moveFingers(s,dt);applyGrip(s,dt);s.world.step(dt);
 // Remove numerical energy spikes from compound contacts, not ordinary gravity-driven motion.
 for(const c of s.cages){if(!c.active)continue;const b=c.body,v=b.velocity,w=b.angularVelocity;if(v.length()>5)v.scale(5/v.length(),v);if(w.length()>25)w.scale(25/w.length(),w)}
 for(const c of s.cages){if(!c.active)continue;const p=c.body.position;
  // A win requires passage below the deck, into the physically enclosed shaft.
  const body=c.body;
  if(p.y<.59&&p.y>.425&&p.x>-.369&&p.x<-.185&&p.z>-.326&&p.z<-.116){
   if(s.hook?.c===c)unhook(s);c.active=false;s.world.removeBody(body);s.won.push(c.number);s.notice=String(c.number).padStart(2,"0")+"번 열쇠 획득!";
  }else if(p.y<.36||Math.abs(p.x)>.48||Math.abs(p.z)>.40||!Number.isFinite(p.x+p.y+p.z)){
   // Exceptional numerical escape: restore the last valid supported pose, not a new airborne spawn.
   if(s.hook?.c===c)unhook(s);body.position.copy(c.lastSafe);body.quaternion.copy(c.lastRotation);body.velocity.setZero();body.angularVelocity.setZero();body.aabbNeedsUpdate=true;body.wakeUp();
  }else{
   const speed=body.velocity.length(),spin=body.angularVelocity.length();
   if(p.y>.72&&p.y<.96&&speed<.10&&spin<.24&&s.hook?.c!==c){
    c.lastSafe.copy(p);c.lastRotation.copy(body.quaternion);c.quiet+=dt;
    if(c.quiet>.40&&s.phase==="idle")body.sleep();
   }else c.quiet=0;
  }
 }
}

// Fixed 120 Hz substeps synchronize kinematic fingers with each physics solve.
export function step(s,dt){s.accumulator+=clamp(dt,0,.05);let n=0;while(s.accumulator+1e-9>=1/120&&n++<6){substep(s,1/120);s.accumulator=Math.max(0,s.accumulator-1/120)}}
