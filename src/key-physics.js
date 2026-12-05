import {World,Body,Box,Sphere,Vec3,SAPBroadphase,Material,ContactMaterial,PointToPointConstraint} from "cannon-es";
import {curve,fingerPoint,openAngle,closedAngle} from "./claw-geometry.js";
import {cabinetScale} from "./play-view.js";
import {cageBars,cageScale,chute,home,bounds,guards,tray,eraserSpec,keySpecs,cageMass} from "./cage-geometry.js";
export {chute,home,bounds};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const vec=(x=0,y=0,z=0)=>new Vec3(x,y,z);
const bars=cageBars().map(a=>a.map(v=>v*cageScale));
// Separate narrowphase layers: proxy vs deck/other cages, individual bars vs fingers.
const BULK=1,FINGER=2,LATTICE=4;
function shapeFilter(shape,group,mask){shape.collisionFilterGroup=group;shape.collisionFilterMask=mask;return shape}
function railShape(w,h,d){return shapeFilter(new Box(vec(w/2,h/2,d/2)),LATTICE,FINGER)}

export const packages=[{count:1,price:1000},{count:3,price:3000},{count:6,price:5000},{count:12,price:10000}];
export function purchase(s,count){if(!packages.some(p=>p.count===count))return false;s.credits+=count;return true}
export function makePhysics(numbers){
 const world=new World({gravity:vec(0,-9.81/cabinetScale,0),allowSleep:true});world.broadphase=new SAPBroadphase(world);world.solver.iterations=30;world.solver.tolerance=.0005;world.defaultContactMaterial.friction=.43;world.defaultContactMaterial.restitution=.008;world.defaultContactMaterial.contactEquationStiffness=2e5;world.defaultContactMaterial.contactEquationRelaxation=8;world.defaultContactMaterial.frictionEquationStiffness=1e5;world.defaultContactMaterial.frictionEquationRelaxation=6;
 const plastic=new Material("plastic"),steel=new Material("steel"),deck=new Material("deck");
 world.addContactMaterial(new ContactMaterial(plastic,plastic,{friction:.35,restitution:0,contactEquationStiffness:3e5,contactEquationRelaxation:6}));
 world.addContactMaterial(new ContactMaterial(plastic,deck,{friction:.48,restitution:0,contactEquationStiffness:3e5,contactEquationRelaxation:6}));
 world.addContactMaterial(new ContactMaterial(plastic,steel,{friction:.42,restitution:0,contactEquationStiffness:2e5,contactEquationRelaxation:7}));
 function solid([w,h,d,x,y,z]){const b=new Body({mass:0,material:deck,collisionFilterGroup:BULK,collisionFilterMask:BULK|FINGER,shape:shapeFilter(new Box(vec(w/2,h/2,d/2)),BULK,BULK|FINGER),position:vec(x,y,z)});world.addBody(b)}
 for(const a of [...tray,...guards,[.025,.85,.68,-.423,1.10,0],[.025,.85,.68,.423,1.10,0],[.84,.85,.025,0,1.10,.335],[.84,.85,.025,0,1.10,-.345],[.20,.27,.015,chute.x,.575,-.333],[.20,.27,.015,chute.x,.575,-.110],[.015,.27,.23,-.377,.575,-.221],[.015,.27,.23,-.177,.575,-.221]])solid(a);
 const cages=numbers.map((number,i)=>{
  const row=Math.floor(i/5)%4,col=i%5,stack=i>=20;
  const x=(col-2)*.137+(stack?.008:0),z=-.065+row*.104+(stack?.006:0);
  const b=new Body({mass:cageMass(number),material:plastic,collisionFilterGroup:BULK|LATTICE,collisionFilterMask:BULK|FINGER,position:vec(x,.755+(stack?.077:0),z),linearDamping:.22,angularDamping:.62,allowSleep:true,sleepSpeedLimit:.12,sleepTimeLimit:.45});
  b.quaternion.setFromEuler(stack?.13:0,(i%5-2)*.14,stack?.16:0);
  // Each plastic bar is an actual collider; the eraser and attached metal key have separate shapes.
  b.addShape(shapeFilter(new Box(vec(.0315,.0315,.0315)),BULK,BULK));
  for(const [w,h,d,x,y,z] of bars)b.addShape(railShape(w,h,d),vec(x,y,z));
  for(const [w,h,d,x,y,z] of keySpecs)b.addShape(shapeFilter(new Box(vec(w*cageScale/2,h*cageScale/2,d*cageScale/2)),BULK,BULK|FINGER),vec(x*cageScale,y*cageScale,z*cageScale));
  const [ew,eh,ed,ex,ey,ez]=eraserSpec.map(v=>v*cageScale);
  b.addShape(railShape(ew,eh,ed),vec(ex,ey,ez));
  world.addBody(b);return {number,body:b,active:true,lastSafe:b.position.clone(),lastRotation:b.quaternion.clone(),quiet:0};
 });
 const fingers=Array.from({length:3},(_,i)=>Array.from({length:curve.length-2},(_,j)=>{const b=new Body({mass:0,type:Body.KINEMATIC,material:steel,shape:shapeFilter(new Sphere(.0036),FINGER,BULK|LATTICE),collisionFilterGroup:FINGER,collisionFilterMask:BULK|LATTICE});world.addBody(b);return b}));
 const s={world,cages,fingers,phase:"idle",time:0,x:home.x,y:home.y,z:home.z,grip:0,credits:0,won:[],notice:"",hook:null,attempts:0,accumulator:0,gripTried:false,angles:[openAngle,openAngle,openAngle],contacts:[],settled:false,quietTime:0,anchors:[],stats:{hooks:0,peakLift:0,slips:0}};
 // Only the active cabinet runs full simulation; initial settling is performed on entry.
 moveFingers(s,1/120,true);return s;
}
export function fingerTip(s,i){return vec(...fingerPoint(s,i,curve.length-1))}
function moveFingers(s,dt,instant=false){
 const active=["descend","grip","lift","transfer","release"].includes(s.phase);
 for(let i=0;i<3;i++)for(let j=0;j<s.fingers[i].length;j++){
  const b=s.fingers[i][j],target=vec(...fingerPoint(s,i,j+2));
  if(instant||!active){b.position.copy(target);b.velocity.setZero()}else{
   target.vsub(b.position,b.velocity);b.velocity.scale(1/dt,b.velocity);
   if(b.velocity.length()>2.4)b.velocity.scale(2.4/b.velocity.length(),b.velocity);
  }
  b.collisionFilterMask=active?(BULK|LATTICE):0;b.collisionResponse=active;b.aabbNeedsUpdate=true;
 }
}
export function aim(s,x,z,dt){if(s.phase!=="idle")return;s.x=clamp(s.x+x*dt*.30,-bounds.x,bounds.x);s.z=clamp(s.z+z*dt*.30,-bounds.z,bounds.z)}
export function start(s){
 if(s.phase!=="idle"||s.credits<=0||!s.cages.some(c=>c.active))return false;
 s.credits--;s.attempts++;s.gripTried=false;s.contacts=[];s.angles.fill(openAngle);s.notice="";s.fromX=s.x;s.fromZ=s.z;s.phase="descend";s.time=0;
 let top=.747;for(const c of s.cages){const p=c.body.position;if(c.active&&Math.hypot(p.x-s.x,p.z-s.z)<.075)top=Math.max(top,p.y+.030)}
 s.grabY=clamp(top+.052,.80,1.15);s.quietTime=0;s.settled=false;return true;
}
function next(s,p){s.phase=p;s.time=0}
function unhook(s){
 if(!s.hook)return;
 for(const {anchor,constraint} of s.anchors){s.world.removeConstraint(constraint);s.world.removeBody(anchor)}
 s.anchors=[];s.hook=null;
}
function contactCandidates(s){
 const candidates=[];
 for(let i=0;i<3;i++)for(const c of s.cages){
  if(!c.active||Math.hypot(c.body.position.x-s.x,c.body.position.z-s.z)>.13||Math.abs(c.body.position.y-s.y)>.18)continue;
  let best=null;
  for(let j=3;j<curve.length;j++){
   const tip=vec(...fingerPoint(s,i,j)),local=c.body.pointToLocalFrame(tip);
   for(const [w,h,d,x,y,z] of bars){
    const q=vec(clamp(local.x,x-w/2,x+w/2),clamp(local.y,y-h/2,y+h/2),clamp(local.z,z-d/2,z+d/2));
    const dist=q.distanceTo(local);if(dist>.009)continue;
    const point=c.body.pointToWorldFrame(q),dy=point.y-tip.y;
    // Horizontal rails that can sit on the inner hook, not arbitrary proximity to a vertical bar.
    const axis=w>h&&w>d?vec(1,0,0):d>h&&d>w?vec(0,0,1):vec(0,1,0);
    const railDirection=c.body.quaternion.vmult(axis);
    const under=dy>=-.002&&dy<.010&&Math.abs(railDirection.y)<.78;
    // Opposing lateral contacts may hold by friction even without an undercut.
    const radial=vec(Math.cos(i*2*Math.PI/3),0,-Math.sin(i*2*Math.PI/3));
    const lateral=point.vsub(tip).dot(radial)<.003;
    if(!under&&!lateral)continue;
    const score=dist+(under?0:.004);
    if(!best||score<best.score)best={c,i,j,p:q,dist,score,under,lateral};
   }
  }
  if(best)candidates.push(best);
 }
 return candidates;
}
function attach(s,hits){
 const c=hits[0].c,body=c.body;
 const supports=hits.length,weight=body.mass*9.81/cabinetScale;
 // Force in cabinet coordinates, with a real motor budget shared across the active contacts.
 const budget=hits.some(h=>h.under)?Math.min(.95,weight*2.5):Math.min(.65,weight*1.65);
 s.hook={c,hits,budget,overload:0,startY:body.position.y};
 for(const hit of hits){
  const tip=vec(...fingerPoint(s,hit.i,hit.j)),point=body.pointToWorldFrame(hit.p);
  const anchor=new Body({mass:0,type:Body.KINEMATIC,collisionFilterGroup:0,collisionFilterMask:0,position:point});
  s.world.addBody(anchor);
  const constraint=new PointToPointConstraint(body,hit.p,anchor,vec(),budget/supports);
  constraint.collideConnected=false;
  for(const eq of constraint.equations)eq.setSpookParams(18000,5,1/120);
  s.world.addConstraint(constraint);s.anchors.push({anchor,constraint,hit,offset:point.vsub(tip)});
 }
 body.wakeUp();s.stats.hooks++;
}
function tryHook(s){
 if(s.hook)return;
 const candidates=contactCandidates(s),groups=new Map();
 for(const hit of candidates){const list=groups.get(hit.c)||[];list.push(hit);groups.set(hit.c,list)}
 const valid=[...groups.values()].filter(h=>h.some(x=>x.under)||h.filter(x=>x.lateral).length>=2);
 valid.sort((a,b)=>(b.length-a.length)||(a[0].score-b[0].score));
 if(!valid.length)return;
 const hits=valid[0].sort((a,b)=>a.score-b.score);
 // One hook may suspend a cage; a second contact on that cage resists rotation.
 const primary=hits.find(h=>h.under)||hits[0];
 const other=hits.find(h=>h.i!==primary.i);
 attach(s,other?[primary,other]:[primary]);
}
function updateGrip(s,dt){
 const h=s.hook;if(!h)return;
 let maxError=0;
 for(const {anchor,hit,offset} of s.anchors){
  const target=vec(...fingerPoint(s,hit.i,hit.j)).vadd(offset);
  target.vsub(anchor.position,anchor.velocity);anchor.velocity.scale(1/dt,anchor.velocity);
  const point=h.c.body.pointToWorldFrame(hit.p);
  maxError=Math.max(maxError,point.distanceTo(target));
 }
 // A snag releases only after sustained displacement against the limited drive.
 h.overload=maxError>.030?h.overload+dt:Math.max(0,h.overload-dt*2);
 if(h.overload>.16||maxError>.065){unhook(s);s.gripTried=true;s.stats.slips++;s.notice="망이 미끄러졌어요.";return}
 s.stats.peakLift=Math.max(s.stats.peakLift,h.c.body.position.y-h.startY);
 h.c.body.wakeUp();
}
const smooth=t=>t*t*(3-2*t);
function substep(s,dt){
if(s.phase==="idle"&&s.settled)return;
 s.time+=dt;const t=d=>Math.min(1,s.time/d);
 if(s.phase==="descend"){s.y=mix(home.y,s.grabY,smooth(t(.85)));s.grip=0;if(t(.85)===1)next(s,"grip")}
 else if(s.phase==="grip"){s.grip=t(.5);for(let i=0;i<3;i++){const target=openAngle+(closedAngle-openAngle)*s.grip;if(!s.hook||!s.hook.hits.some(h=>h.i===i))s.angles[i]=target;}if(!s.gripTried&&s.grip>.20)tryHook(s);if(t(.5)===1){s.gripTried=true;next(s,"lift")}}
 else if(s.phase==="lift"){s.y=mix(s.grabY,home.y,smooth(t(1.45)));if(t(1.45)===1)next(s,"transfer")}
 else if(s.phase==="transfer"){s.x=mix(s.fromX,chute.x,smooth(t(1.10)));s.z=mix(s.fromZ,chute.z,smooth(t(1.10)));if(t(1.10)===1)next(s,"release")}
 else if(s.phase==="release"){if(s.time<.16){s.grip=1}else{if(s.hook)unhook(s);s.grip=1-Math.min(1,(s.time-.16)/.30);s.angles.fill(openAngle+(closedAngle-openAngle)*s.grip)}if(t(1.20)===1)next(s,"return")}
 else if(s.phase==="return"){s.x=mix(chute.x,home.x,t(.75));s.z=mix(chute.z,home.z,t(.75));if(t(.75)===1){s.angles.fill(openAngle);if(!s.notice)s.notice="아쉽게 놓쳤어요.";next(s,"idle")}}
 moveFingers(s,dt);updateGrip(s,dt);s.world.step(dt);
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
   if(p.y>.72&&p.y<.96&&speed<.08&&spin<.30&&s.hook?.c!==c){
    c.lastSafe.copy(p);c.lastRotation.copy(body.quaternion);c.quiet+=dt;
    if(c.quiet>.55&&s.phase==="idle")body.sleep();
   }else c.quiet=0;
  }
 }
 if(s.phase==="idle"){
  const active=s.cages.filter(c=>c.active);
  const allQuiet=active.every(c=>c.body.sleepState===Body.SLEEPING||(c.body.position.y>.72&&c.body.position.y<1.0&&c.body.velocity.length()<.08&&c.body.angularVelocity.length()<.30));
  s.quietTime=allQuiet?s.quietTime+dt:0;
  if(s.quietTime>.65){for(const c of active)c.body.sleep();s.settled=true}
 }else{s.quietTime=0;s.settled=false}
}

// Fixed 120 Hz substeps synchronize kinematic fingers with each physics solve.
export function step(s,dt){s.accumulator+=clamp(dt,0,.05);let n=0;while(s.accumulator+1e-9>=1/120&&n++<6){substep(s,1/120);s.accumulator=Math.max(0,s.accumulator-1/120)}}
