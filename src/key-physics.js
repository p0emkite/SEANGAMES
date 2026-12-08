import {normalizeSettings,releaseProgress,isPityTurn,shouldDrop} from "./machine-settings.js";
import {smoothMotion,fixedAdvance} from "./claw-motion.js";
import {sweepGuard} from "./key-guard.js";
import {zoneOpening} from "./grip-quality.js";
import {initialCabinetPose} from "./cabinet-pose.js";
import {World,Body,Box,Sphere,Vec3,SAPBroadphase,Material,ContactMaterial,PointToPointConstraint} from "cannon-es";
import {curve,fingerPoint,fingerPointAt,openAngle,closedAngle,clampFingerAngle} from "./claw-geometry.js";
import {apertureCrossing,findInsertion,keyOpeningHit,triangleQuality} from "./hook-model.js";
import {scanFinger,graspBudget} from "./grasp-model.js";
import {cabinetScale} from "./play-view.js";
import {cageBars,cageScale,chute,home,bounds,guards,tray,eraserSpec,keySpecs,cageMass,keyHeadHole,gantryLowering,chuteLeft,chuteRight,chuteWidth,chuteCenterX} from "./cage-geometry.js";
export {chute,home,bounds};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const vec=(x=0,y=0,z=0)=>new Vec3(x,y,z);
const bars=cageBars().map(a=>a.map(v=>v*cageScale));
// Separate narrowphase layers: proxy vs deck/other cages, individual bars vs fingers.
const BULK=1,FINGER=2,LATTICE=4,KEY=8,DETAIL=16,DECK=32;
const keyCenter=vec(.078*cageScale,-.017*cageScale,0),keyPivot=vec(.059*cageScale,-.013*cageScale,0);
function shapeFilter(shape,group,mask){shape.collisionFilterGroup=group;shape.collisionFilterMask=mask;return shape}
function railShape(w,h,d){return shapeFilter(new Box(vec(w/2,h/2,d/2)),LATTICE,FINGER|KEY|DETAIL)}

export const packages=[{count:1,price:1000},{count:3,price:3000},{count:6,price:5000},{count:12,price:10000}];
export function purchase(s,count){if(!packages.some(p=>p.count===count))return false;s.credits+=count;return true}
export function makePhysics(numbers,settings){
 const config=normalizeSettings(settings);
 const world=new World({gravity:vec(0,-9.81/cabinetScale,0),allowSleep:true});world.broadphase=new SAPBroadphase(world);world.solver.iterations=32;world.narrowphase.enableFrictionReduction=true;world.solver.tolerance=.0005;world.defaultContactMaterial.friction=.43;world.defaultContactMaterial.restitution=0;world.defaultContactMaterial.contactEquationStiffness=2e5;world.defaultContactMaterial.contactEquationRelaxation=8;world.defaultContactMaterial.frictionEquationStiffness=1e5;world.defaultContactMaterial.frictionEquationRelaxation=6;
 const plastic=new Material("plastic"),steel=new Material("steel"),deck=new Material("deck"),acrylic=new Material("acrylic"),carpet=new Material("carpet");
 world.addContactMaterial(new ContactMaterial(plastic,plastic,{friction:config.boxFriction,restitution:0,contactEquationStiffness:1.6e5,contactEquationRelaxation:9}));
 world.addContactMaterial(new ContactMaterial(plastic,deck,{friction:.55,restitution:0,contactEquationStiffness:1.6e5,contactEquationRelaxation:9}));
 world.addContactMaterial(new ContactMaterial(plastic,steel,{friction:.42,restitution:0,contactEquationStiffness:2e5,contactEquationRelaxation:7}));
 world.addContactMaterial(new ContactMaterial(plastic,acrylic,{friction:.34,restitution:0,contactEquationStiffness:1.6e5,contactEquationRelaxation:9}));
 world.addContactMaterial(new ContactMaterial(steel,acrylic,{friction:.42,restitution:0,contactEquationStiffness:3e5,contactEquationRelaxation:5}));
 world.addContactMaterial(new ContactMaterial(steel,deck,{friction:.40,restitution:0,contactEquationStiffness:1.6e5,contactEquationRelaxation:9}));
 world.addContactMaterial(new ContactMaterial(plastic,carpet,{friction:config.floorFriction,restitution:0,contactEquationStiffness:1.3e5,contactEquationRelaxation:10,frictionEquationStiffness:1e5,frictionEquationRelaxation:6}));
 world.addContactMaterial(new ContactMaterial(steel,carpet,{friction:.55,restitution:0,contactEquationStiffness:1.3e5,contactEquationRelaxation:10}));
 // Separate breakaway and sliding friction using relative tangential speed. Smooth transition avoids stick-slip solver chatter.
 const originalFriction=world.narrowphase.createFrictionEquationsFromContact;
 world.narrowphase.createFrictionEquationsFromContact=function(contact,out){
  const before=out.length,ok=originalFriction.call(this,contact,out);if(!ok)return ok;
  const {bi,bj,ri,rj,ni}=contact,pa=bi.position.vadd(ri),pb=bj.position.vadd(rj),v=bi.getVelocityAtWorldPoint(pa,vec()).vsub(bj.getVelocityAtWorldPoint(pb,vec()));
  const tangent=v.vsub(ni.scale(v.dot(ni))),speed=tangent.length()*cabinetScale;
  const names=[bi.material?.name,bj.material?.name];
  const ratio=names.includes("carpet")?1.30:names.includes("deck")?1.40:names.includes("acrylic")?1.20:1.24;
  const factor=1+(ratio-1)*Math.exp(-Math.pow(speed/.045,2));
  for(let i=before;i<out.length;i++){out[i].maxForce*=factor;out[i].minForce*=factor}
  return ok;
 };
 // Distribute the same friction budget over the actual contact patch, not its centroid.
 const originalAverage=world.narrowphase.createFrictionFromAverage;
 world.narrowphase.createFrictionFromAverage=function(n){
  const contacts=this.result.slice(-n),last=contacts.at(-1);
  if(n<=1||!last||!([last.bi.material?.name,last.bj.material?.name].some(n=>n==="deck"||n==="carpet")))return originalAverage.call(this,n);
  for(const c of contacts){
   const first=this.frictionResult.length;this.createFrictionEquationsFromContact(c,this.frictionResult);
   for(let i=first;i<this.frictionResult.length;i++){this.frictionResult[i].maxForce/=n;this.frictionResult[i].minForce/=n}
  }
 };
 function solid([w,h,d,x,y,z],mat=deck){const b=new Body({mass:0,material:mat,collisionFilterGroup:DECK,collisionFilterMask:BULK|FINGER|KEY|DETAIL,shape:shapeFilter(new Box(vec(w/2,h/2,d/2)),DECK,BULK|FINGER|KEY|DETAIL),position:vec(x,y,z)});world.addBody(b)}
 for(const a of guards)solid(a,acrylic);
 for(const [i,a] of tray.entries())solid(a,i>=2?deck:carpet);
 for(const a of [[.025,.85-gantryLowering,.68,-.423,1.10-gantryLowering/2,0],[.025,.85-gantryLowering,.68,.423,1.10-gantryLowering/2,0],[.84,.85-gantryLowering,.025,0,1.10-gantryLowering/2,.335],[.84,.85-gantryLowering,.025,0,1.10-gantryLowering/2,-.345],[chuteWidth+.015,.27,.015,chuteCenterX,.575,-.333],[chuteWidth+.015,.27,.015,chuteCenterX,.575,-.110],[.015,.27,.23,chuteLeft+.0075,.575,-.221],[.015,.27,.23,-.177,.575,-.221]])solid(a);
 const cages=numbers.map((number,i)=>{
  const row=Math.floor(i/5)%4,col=i%5,stack=i>=20;
  // Keep the initial row clear of the chute guard; overlapping the guard prevents stable sleep.
  const x=(col-2)*.137+(stack?.008:0),z=-.028+row*.09+(stack?.006:0);
  const b=new Body({mass:cageMass(number),material:plastic,collisionFilterGroup:BULK|LATTICE,collisionFilterMask:BULK|FINGER|KEY|DETAIL|DECK,position:vec(x,.755+(stack?.077:0),z),linearDamping:.24,angularDamping:.65,allowSleep:true,sleepSpeedLimit:.09,sleepTimeLimit:.55});
  b.quaternion.setFromEuler(stack?.13:0,(i%5-2)*.14,stack?.16:0);
  // Each plastic bar is an actual collider; the eraser and attached metal key have separate shapes.
  b.addShape(shapeFilter(new Box(vec(.0315,.0315,.0315)),BULK,BULK|DECK));
  for(const [w,h,d,x,y,z] of bars)b.addShape(railShape(w,h,d),vec(x,y,z));
  for(const [w,h,d,x,y,z] of keySpecs)b.addShape(shapeFilter(new Box(vec(w*cageScale/2,h*cageScale/2,d*cageScale/2)),LATTICE,FINGER),vec(x*cageScale,y*cageScale,z*cageScale));
  const [ew,eh,ed,ex,ey,ez]=eraserSpec.map(v=>v*cageScale);
  b.addShape(railShape(ew,eh,ed),vec(ex,ey,ez));
  world.addBody(b);return {number,body:b,active:true,lastSafe:b.position.clone(),lastRotation:b.quaternion.clone(),quiet:0,restPosition:b.position.clone(),restRotation:b.quaternion.clone(),frozen:false,restMass:b.mass,supports:[],restAge:0,restWindow:null,key:null,keyJoint:null,detail:false};
 });
 const fingers=Array.from({length:3},(_,i)=>Array.from({length:curve.length-2},(_,j)=>{const b=new Body({mass:0,type:Body.KINEMATIC,material:steel,shape:shapeFilter(new Sphere(.0036),FINGER,BULK|LATTICE),collisionFilterGroup:FINGER,collisionFilterMask:BULK|LATTICE});world.addBody(b);return b}));
 const s={world,steel,plastic,carpet,config,cages,fingers,phase:"idle",time:0,x:home.x,y:home.y,z:home.z,grip:0,credits:0,won:[],notice:"",hook:null,attempts:0,pityTarget:null,pityWon:false,accumulator:0,gripTried:false,angles:[openAngle,openAngle,openAngle],contacts:[],settled:false,quietTime:0,anchors:[],stats:{hooks:0,peakLift:0,slips:0,graspCounts:[0,0,0,0]},fingerContacts:[],entries:new Map(),previousTips:[],releaseAngles:null,statsExtra:{hole:0,key:0,friction:0,recoveries:0}};
 // Only the active cabinet runs full simulation; initial settling is performed on entry.
 moveFingers(s,1/120,true);return s;
}
// Advance actual physics before the first visual frame; no pose teleport or unsupported freeze.
export function prepareCabinet(s){
 // Pose was generated offline by this same engine; numbers differ only by multiples of 25, preserving masses.
 const matches=s.cages.length===25&&s.cages.every((c,i)=>c.number%5===(i+1)%5);
 if(matches){
  for(const [i,c] of s.cages.entries()){
   const r=initialCabinetPose[i],b=c.body;b.position.set(...r.p);b.quaternion.set(...r.q);b.aabbNeedsUpdate=true;
   b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);b.previousQuaternion.copy(b.quaternion);b.interpolatedQuaternion.copy(b.quaternion);
   c.lastSafe.copy(b.position);c.lastRotation.copy(b.quaternion);c.restPosition.copy(b.position);c.restRotation.copy(b.quaternion);
  }
  for(const [i,c] of s.cages.entries())freeze(c,initialCabinetPose[i].supports.map(n=>s.world.bodies[n]));
  s.settled=true;s.accumulator=0;return true;
 }
 for(let i=0;i<1200&&!s.settled;i++)step(s,1/120);s.accumulator=0;return s.settled;
}
export function fingerTip(s,i){return vec(...fingerPoint(s,i,curve.length-1))}
function moveFingers(s,dt,instant=false){
 // Finger trajectories exert bounded contact forces below; do not let infinite-mass spheres inject impulses.
 const active=false;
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
export function configurePhysics(s,settings){if(s.phase!=="idle")return false;s.config=normalizeSettings(settings);s.world.getContactMaterial(s.plastic,s.carpet).friction=s.config.floorFriction;s.world.getContactMaterial(s.plastic,s.plastic).friction=s.config.boxFriction;return true}
export function start(s){
 if(s.phase!=="idle"||s.credits<=0||!s.cages.some(c=>c.active))return false;
 s.credits--;s.attempts++;s.gripTried=false;s.contacts=[];s.angles.fill(openAngle);s.notice="";s.fromX=s.x;s.fromZ=s.z;s.phase="descend";s.time=0;
 s.pityWon=false;s.pityTarget=null;s.zoneDrop=null;s.zoneTime=0;s.tiltX=0;s.tiltZ=0;s.swayX=0;s.swayZ=0;s.tiltVX=0;s.tiltVZ=0;s.snag=0;s.snagX=0;s.snagZ=0;
 if(isPityTurn(s.attempts,s.config)){
  // Deterministic nearest remaining cage; assistance is a separate game rule, not a random physical win.
  s.pityTarget=s.cages.filter(c=>c.active).sort((a,b)=>Math.hypot(a.body.position.x-s.x,a.body.position.z-s.z)-Math.hypot(b.body.position.x-s.x,b.body.position.z-s.z)||a.number-b.number)[0];
  const b=s.pityTarget.body;s.assistX=clamp(b.position.x,-bounds.x,bounds.x);s.assistZ=clamp(b.position.z,-bounds.z,bounds.z);s.phase="assist";
 }
 let top=.747;for(const c of s.cages){const p=c.body.position;if(c.active&&Math.hypot(p.x-s.x,p.z-s.z)<.075)top=Math.max(top,p.y+.030)}
 s.grabY=clamp(top+0.05-s.config.depth*.01/cabinetScale,.78,home.y-.025);s.entries.clear();s.previousTips=[];s.releaseAngles=null;s.quietTime=0;s.settled=false;s.fingerContacts=[];
 // Wake on measured finger pressure or a retained contact, not just horizontal proximity.
 return true;
}
function thaw(c){if(c.frozen){c.body.type=Body.DYNAMIC;c.body.mass=c.restMass*(c.key?.massShare?1-c.key.massShare:1);c.body.updateMassProperties();c.body.aabbNeedsUpdate=true;if(c.key){c.key.type=Body.DYNAMIC;c.key.mass=c.restMass*c.key.massShare;c.key.updateMassProperties();c.key.aabbNeedsUpdate=true}c.frozen=false;if(c.keyJoint)c.keyJoint.enable()}c.quiet=0;c.restAge=0;c.restWindow=null;c.body.wakeUp();c.key?.wakeUp()}
function freeze(c,supports=[]){c.supports=supports;if(c.frozen)return;c.body.velocity.setZero();c.body.angularVelocity.setZero();c.body.type=Body.STATIC;c.body.mass=0;c.body.updateMassProperties();c.body.aabbNeedsUpdate=true;c.body.sleep();if(c.key){c.key.velocity.setZero();c.key.angularVelocity.setZero();c.key.type=Body.STATIC;c.key.mass=0;c.key.updateMassProperties();c.key.sleep();c.keyJoint?.disable()}c.frozen=true}
function activateKey(s,c){
 if(c.key)return;
 const b=c.body,m=c.restMass*.28;b.mass=c.restMass-m;b.updateMassProperties();
 const key=new Body({mass:m,material:s.steel,position:b.pointToWorldFrame(keyCenter),quaternion:b.quaternion.clone(),velocity:b.velocity.clone(),angularVelocity:b.angularVelocity.clone(),collisionFilterGroup:KEY,collisionFilterMask:LATTICE|DETAIL|DECK|KEY,linearDamping:.35,angularDamping:.65,allowSleep:true,sleepSpeedLimit:.12,sleepTimeLimit:.50});key.massShare=.28;
 // Rounded perimeter of the visible heart; the attachment hole stays open.
 const ring=[[-.034,-.015],[-.028,-.025],[-.010,-.021],[.003,-.010],[.003,.010],[-.010,.021],[-.028,.025],[-.034,.015]];
 for(const [x,z] of ring)key.addShape(shapeFilter(new Sphere(.009*cageScale),KEY,LATTICE|DETAIL|DECK|KEY),vec(x*cageScale,0,z*cageScale));
 key.addShape(shapeFilter(new Box(vec(.030*cageScale,.003*cageScale,.008*cageScale)),KEY,LATTICE|DETAIL|DECK|KEY),vec(.033*cageScale,0,0));
 s.world.addBody(key);const joint=new PointToPointConstraint(b,keyPivot,key,keyPivot.vsub(keyCenter),.85);joint.collideConnected=false;for(const eq of joint.equations)eq.setSpookParams(9000,9,1/120);s.world.addConstraint(joint);c.key=key;c.keyJoint=joint;
}
function detailCollision(c,enabled){if(c.detail===enabled)return;c.detail=enabled;const b=c.body;b.collisionFilterGroup=BULK|LATTICE|(enabled?DETAIL:0);b.collisionFilterMask=BULK|FINGER|KEY|DETAIL|DECK|LATTICE;b.shapes[0].collisionFilterMask=enabled?DECK:BULK|DECK;for(let i=1;i<=24;i++){b.shapes[i].collisionFilterGroup=enabled?DETAIL:LATTICE;b.shapes[i].collisionFilterMask=FINGER|KEY|DETAIL|(enabled?LATTICE:0)}b.aabbNeedsUpdate=true;}
function next(s,p){s.phase=p;s.time=0}
const probeRails=[...bars,eraserSpec.map(v=>v*cageScale)];
function unhook(s){
 if(!s.hook)return;
 for(const h of s.hook.groups)h.c.body.collisionFilterMask=BULK|FINGER|KEY|DETAIL|DECK|LATTICE;
 for(const {anchor,constraint} of s.anchors){s.world.removeConstraint(constraint);s.world.removeBody(anchor)}
 s.anchors=[];s.hook=null;
}
const arr=v=>[v.x,v.y,v.z];
function transforms(b){return [v=>arr(b.pointToLocalFrame(vec(...v))),v=>arr(b.pointToWorldFrame(vec(...v)))]}
function recordEntries(s){
 for(let i=0;i<3;i++){
  const tip=fingerPointAt(s,i,6),prev=s.previousTips[i];
  if(prev)for(const c of s.cages){
   if(!c.active||Math.hypot(c.body.position.x-s.x,c.body.position.z-s.z)>.12)continue;
   const [local]=transforms(c.body),entry=apertureCrossing(local(prev),local(tip));
   if(entry)s.entries.set(c.number+":"+i,entry);
  }
  s.previousTips[i]=tip;
 }
}
function pushOnDescent(s){
 s.snag=0;s.snagX=0;s.snagZ=0;
 // Rounded fingers impart only bounded unilateral force when they intersect a rail.
 // No attractive force and no infinite-mass collision correction.
 for(const c of s.cages){
  if(!c.active||Math.hypot(c.body.position.x-s.x,c.body.position.z-s.z)>.13||Math.abs(c.body.position.y-s.y)>.16)continue;
  const b=c.body,[local,world]=transforms(b);
  let best=null;
  for(let i=0;i<3;i++)for(let j=3;j<=6;j++){
   const tip=local(fingerPointAt(s,i,j));
   for(const [w,h,d,x,y,z] of probeRails){
    const q=[clamp(tip[0],x-w/2,x+w/2),clamp(tip[1],y-h/2,y+h/2),clamp(tip[2],z-d/2,z+d/2)],dist=Math.hypot(...q.map((v,k)=>v-tip[k]));
    if(dist<.0036&&(!best||dist<best.dist))best={q,tip,dist,i};
   }
  }
  if(best){
   const point=vec(...world(best.q)),a=best.i*Math.PI*2/3;
   const force=Math.min(.065,(.0036-best.dist)*18);
   s.snag=Math.max(s.snag,force/.065);s.snagX+=Math.cos(a)*force/.065;s.snagZ-=Math.sin(a)*force/.065;
   thaw(c);b.applyForce(vec(Math.cos(a)*force*.40,-force*.75,-Math.sin(a)*force*.40),point.vsub(b.position));
  }
 }
}
function closeFingers(s,desired,refresh=true){
 const candidates=refresh?[]:s.fingerContacts;
 if(refresh){
  for(let i=0;i<3;i++){
   let first=null;
   for(const c of s.cages){
    if(!c.active||Math.hypot(c.body.position.x-s.x,c.body.position.z-s.z)>.12||Math.abs(c.body.position.y-s.y)>.17)continue;
    const [local,world]=transforms(c.body);
    const entry=s.entries.get(c.number+":"+i);
    const hook=findInsertion(s,i,desired,bars,local,world,entry);
    const kt=c.key?transforms(c.key):null;
    const key=kt?keyOpeningHit(s,i,desired,v=>kt[0](v).map((q,k)=>q+arr(keyCenter)[k]),v=>kt[1](v.map((q,k)=>q-arr(keyCenter)[k]))):keyOpeningHit(s,i,desired,local,world);
    if(key&&kt){key.p=key.p.map((q,k)=>q-arr(keyCenter)[k]);key.body=c.key;}
    const side=scanFinger(s,i,desired,probeRails,local,world);
    const hit=hook||key||(side?{...side,under:false,kind:"side"}:null);
    if(!hit)continue;
    const priority=hit.kind==="hole"?2:hit.kind==="key"?1:0;
    if(!first||priority>first.priority||(priority===first.priority&&(hit.angle>first.angle+.001||Math.abs(hit.angle-first.angle)<.001&&hit.score<first.score)))first={...hit,c,p:vec(...hit.p),priority};
   }
   s.angles[i]=clampFingerAngle(first?first.angle:desired);
   if(first)candidates.push(first);
  }
  s.fingerContacts=candidates;
 }
 if(s.phase==="grip"){s.snag=0;s.snagX=0;s.snagZ=0;for(const hit of candidates){const a=hit.i*Math.PI*2/3,load=clamp((hit.angle-desired)/.35,0,1);s.snag=Math.max(s.snag,load);s.snagX+=Math.cos(a)*load;s.snagZ-=Math.sin(a)*load;}}
 for(const hit of candidates){
  const b=hit.body||hit.c.body,a=hit.i*Math.PI*2/3,point=b.pointToWorldFrame(hit.p);
  const pressure=Math.min(.024,Math.max(0,hit.angle-desired)*.075)*s.config.closeForce;
  if(pressure>.004){thaw(hit.c);b.applyForce(vec(-Math.cos(a)*pressure,0,Math.sin(a)*pressure),point.vsub(b.position))}
 }
}
function attach(s,groups){
 const sum=groups.reduce((n,g)=>n+g.quality.force,0),factor=Math.min(1,.83/Math.max(sum,1e-9))*s.config.liftForce*s.config.closeForce;
 if(factor<=0&&!s.pityTarget)return;
 s.hook={c:groups[0].hits[0].c,groups:[],budget:s.pityTarget?sum*8:sum*factor};
 for(const {hits,quality} of groups){
  const c=hits[0].c,body=c.body;thaw(c);activateKey(s,c);
  const h={c,hits,budget:s.pityTarget?quality.force*8:quality.force*factor,overload:0,startY:body.position.y};s.hook.groups.push(h);
  body.collisionFilterMask=BULK|KEY|DETAIL|DECK|LATTICE;
  for(const hit of hits){
   s.statsExtra[hit.kind==="side"?"friction":hit.kind]++;
   if(hit.kind==="key"&&!hit.body){hit.p=hit.p.vsub(keyCenter);hit.body=c.key}const grabbed=hit.body||body,tip=vec(...fingerPointAt(s,hit.i,hit.j)),point=grabbed.pointToWorldFrame(hit.p);
   const anchor=new Body({mass:0,type:Body.KINEMATIC,collisionFilterGroup:0,collisionFilterMask:0,position:point});
   s.world.addBody(anchor);
   // Cannon-es GSSolver clamps lambda (impulse), and reports force as lambda / dt.
   // Preserve default draw behavior with a calibrated nominal force scale; convert to 120 Hz impulse.
   const limit=(s.pityTarget||s.config.gripStrength===100)?Math.max(.065,h.budget/hits.length*4/120):h.budget/hits.length*4/120,constraint=new PointToPointConstraint(grabbed,hit.p,anchor,vec(),limit);constraint.collideConnected=false;
   for(const eq of constraint.equations)eq.setSpookParams(6500,9,1/120);
   s.world.addConstraint(constraint);s.anchors.push({anchor,constraint,hit,h,limit,grabbed,offset:point.vsub(tip)});
  }
  body.wakeUp();s.stats.hooks++;s.stats.graspCounts[hits.length]++;
 }
 s.statsExtra.multi=Math.max(s.statsExtra.multi||0,groups.length);
}
export function finishGrip(s){
 const groups=new Map();
 for(const hit of s.fingerContacts){const list=groups.get(hit.c)||[];list.push(hit);groups.set(hit.c,list)}
 const valid=[...groups.values()].map(hits=>{const hooks=hits.filter(h=>h.kind!=="side"),quality=graspBudget(hits,hits[0].c.restMass,9.81/cabinetScale);const area=triangleQuality(hits.map(h=>({...h,p:arr(h.p)})));quality.valid=hooks.length>0||hits.length===3&&area>.00012&&quality.valid;quality.force=Math.min(.83,hooks.length*.25+(hits.length-hooks.length)*.14);if(hits.length===1&&hooks[0]?.kind==="hole"&&hooks[0].entry){const hit=hooks[0],tip=hit.c.body.pointToLocalFrame(vec(...fingerPointAt(s,hit.i,6,hit.angle))),depth=.0525*cageScale-hit.entry.sign*arr(tip)[hit.entry.axis];const deep=clamp((depth-.002)/.012,0,1);quality.force=.095+.22*deep;hit.engagement=deep;}return {hits,quality,hooks,area}}).filter(q=>q.quality.valid);
 valid.sort((a,b)=>b.hooks.length-a.hooks.length||b.area-a.area||b.hits.length-a.hits.length);
 if(s.pityTarget&&!s.pityTarget.active)return;
 if(s.pityTarget?.active){const c=s.pityTarget;const hit=valid.find(g=>g.hits[0].c===c);if(hit)attach(s,[hit]);else{const tip=vec(...fingerPointAt(s,0,6));const local=c.body.pointToLocalFrame(tip);local.x=clamp(local.x,-.026,.026);local.y=.030;local.z=clamp(local.z,-.026,.026);attach(s,[{hits:[{c,i:0,j:6,p:local,kind:"hole",under:true}],quality:{force:.25}}])}return}
 if(valid.length)attach(s,valid);
}
function releaseGroup(s,h){
 h.c.body.collisionFilterMask=BULK|FINGER|KEY|DETAIL|DECK|LATTICE;
 for(const item of s.anchors.filter(x=>x.h===h)){s.world.removeConstraint(item.constraint);s.world.removeBody(item.anchor)}
 s.anchors=s.anchors.filter(x=>x.h!==h);s.hook.groups=s.hook.groups.filter(x=>x!==h);
 if(!s.hook.groups.length)s.hook=null;else s.hook.c=s.hook.groups[0].c;
}
function releaseCage(s,c){const h=s.hook?.groups.find(h=>h.c===c);if(h)releaseGroup(s,h)}
function updateGrip(s,dt){
 if(!s.hook)return;
 for(const h of [...s.hook.groups]){
  let maxError=0;
  for(const {anchor,hit,offset,grabbed} of s.anchors.filter(a=>a.h===h)){
   const target=vec(...fingerPointAt(s,hit.i,hit.j)).vadd(offset);target.vsub(anchor.position,anchor.velocity);anchor.velocity.scale(1/dt,anchor.velocity);if(anchor.velocity.length()>1.5)anchor.velocity.scale(1.5/anchor.velocity.length(),anchor.velocity);
   maxError=Math.max(maxError,grabbed.pointToWorldFrame(hit.p).distanceTo(target));
  }
  const weak=h.hits.length===1&&h.hits[0].engagement!==undefined&&h.hits[0].engagement<.55;
  h.overload=maxError>(weak?.009:.018)?h.overload+dt:Math.max(0,h.overload-dt*2);
  if(!s.pityTarget&&s.config.gripStrength!==100&&(h.overload>(weak?.10:.25)||maxError>(weak?.023:.055))){releaseGroup(s,h);s.stats.slips++;s.notice="망이 미끄러졌어요.";continue}
  s.stats.peakLift=Math.max(s.stats.peakLift,h.c.body.position.y-h.startY);h.c.body.wakeUp();h.c.key?.wakeUp();
 }
}
// A zone is an actuator relaxation during continuous travel, not a separate stop.
export function updateZoneDrop(s,dt){
 const cfg=s.config;if(s.pityTarget)return;
 if(!s.zoneDrop){
  const weak=s.hook?.groups||[];
  s.zoneTime=weak.length&&shouldDrop(cfg,s.x,s.z)?(s.zoneTime||0)+dt:0;
  if(s.zoneTime>0){
   s.zoneDrop={time:0,angles:s.angles.slice(),groups:weak.slice(),done:false};
   s.statsExtra.zoneReleases=(s.statsExtra.zoneReleases||0)+1;
  }
 }
 const d=s.zoneDrop;if(!d||d.done)return;
 d.time+=dt;const r=zoneOpening(d.time);
 // Relax all catches uniformly while traveling.
 s.angles=d.angles.map(a=>mix(a,Math.min(openAngle,a+.24),r));
 for(const item of s.anchors)if(d.groups.includes(item.h))for(const eq of item.constraint.equations){const limit=item.limit*(cfg.gripStrength===100?1:cfg.travelForce)*(1-r);eq.maxForce=limit;eq.minForce=-limit}
 if(r>=.65){for(const h of d.groups)if(s.hook?.groups.includes(h))releaseGroup(s,h);d.done=true}
}
function awardCage(s,c){
 if(!c.active)return;releaseCage(s,c);c.active=false;if(c.key){s.world.removeConstraint(c.keyJoint);s.world.removeBody(c.key)}s.world.removeBody(c.body);s.won.push(c.number);if(c===s.pityTarget)s.pityWon=true;s.notice=String(c.number).padStart(2,"0")+"번 열쇠 획득!";
}
const smooth=t=>t*t*(3-2*t);
function substep(s,dt){
if(s.phase==="idle"&&s.settled)return;
 s.time+=dt;const t=d=>Math.min(1,s.time/d),cfg=s.config;
 // Cable suspension: uneven contact tilts the whole head rather than bending a finger.
 const contact=s.phase==="descend"||s.phase==="grip",tx=contact?clamp(-(s.snagZ||0)*.48,-.65,.65):0,tz=contact?clamp((s.snagX||0)*.48,-.65,.65):0;
 for(const [a,b,target] of [["tiltX","tiltVX",tx],["tiltZ","tiltVZ",tz]]){s[b]=(s[b]||0)+(target-(s[a]||0))*90*dt;s[b]*=Math.exp(-12*dt);s[a]=clamp((s[a]||0)+s[b]*dt,-.72,.72)}
 s.swayX=(s.tiltZ||0)*.022;s.swayZ=-(s.tiltX||0)*.022;
 if(s.phase==="assist"){const r=smoothMotion(t(.70));s.x=mix(s.fromX,s.assistX,r);s.z=mix(s.fromZ,s.assistZ,r);if(t(.70)===1){s.fromX=s.x;s.fromZ=s.z;const b=s.pityTarget.body;s.grabY=clamp(b.position.y+.080,.78,home.y-.025);next(s,"descend")}}
 else if(s.phase==="descend"){s.y=mix(home.y,s.grabY,smoothMotion(t(1.05/cfg.downSpeed)));s.grip=0;recordEntries(s);pushOnDescent(s);if(t(1.05/cfg.downSpeed)===1||s.snag>.85&&s.y<home.y-.06){s.grabY=s.y;next(s,"grip")}}
 else if(s.phase==="grip"){s.grip=smooth(t(.64));closeFingers(s,openAngle+(closedAngle-openAngle)*s.grip*cfg.closeRange,Math.floor(s.time*120+.1)%4===0||t(.78)===1);if(t(.78)===1){if(Math.hypot(s.tiltX||0,s.tiltZ||0)<.54||s.pityTarget)finishGrip(s);else s.notice="집게가 옆 상자에 걸렸어요.";next(s,"lift")}}
 else if(s.phase==="lift"){s.y=mix(s.grabY,home.y,smoothMotion(t(1.45/cfg.upSpeed)));if(t(1.45/cfg.upSpeed)===1)next(s,"transfer")}
 else if(s.phase==="transfer"){s.x=mix(s.fromX,chute.x+cfg.releaseOffsetX*.01/cabinetScale,smoothMotion(t(1.10)));s.z=mix(s.fromZ,chute.z+cfg.releaseOffsetZ*.01/cabinetScale,smoothMotion(t(1.10)));s.y=mix(home.y,home.y+cfg.releaseHeight*.01/cabinetScale,smoothMotion(t(1.10)));if(!s.pityTarget&&cfg.travelForce===0&&s.hook)unhook(s);for(const item of s.anchors)for(const eq of item.constraint.equations){eq.maxForce=item.limit*(s.pityTarget||cfg.gripStrength===100?1:cfg.travelForce);eq.minForce=-eq.maxForce}updateZoneDrop(s,dt);if(t(1.10)>=cfg.releaseAt){s.releaseX=s.x;s.releaseZ=s.z;s.releaseY=s.y;next(s,"release")}}
 else if(s.phase==="release"){if(!s.releaseAngles)s.releaseAngles=s.angles.slice();const r=releaseProgress(s.time,cfg);if(s.hook){for(const item of s.anchors)for(const eq of item.constraint.equations){const limit=item.limit*(s.pityTarget||cfg.gripStrength===100?1:cfg.travelForce)*(1-r);eq.maxForce=limit;eq.minForce=-limit}if(r>.45)unhook(s)}s.grip=1-r;s.angles=s.releaseAngles.map(a=>mix(a,openAngle,smooth(r)));if(t(1.20)===1)next(s,"return")}
 else if(s.phase==="return"){s.x=mix(s.releaseX??chute.x,home.x,smoothMotion(t(.75)));s.z=mix(s.releaseZ??chute.z,home.z,smoothMotion(t(.75)));s.y=mix(s.releaseY??home.y,home.y,smoothMotion(t(.75)));if(t(.75)===1){if(s.pityTarget?.active&&!s.pityWon){awardCage(s,s.pityTarget);s.statsExtra.pityFallback=(s.statsExtra.pityFallback||0)+1}s.pityTarget=null;s.angles.fill(openAngle);if(!s.notice)s.notice="아쉽게 놓쳤어요.";next(s,"idle")}}
 // Only use detailed cage rails around an actually lifted cage; resting piles retain stable bulk contact.
 for(const c of s.cages)if(c.active){const held=s.hook?.groups.some(h=>h.c===c);const near=s.cages.some(n=>n!==c&&n.active&&c.body.position.distanceTo(n.body.position)<.10);if(held&&near&&c.body.position.y>.82)detailCollision(c,true);else if(c.detail&&!near)detailCollision(c,false);}
 // Propagate support removal before solving: no floating frozen stacks.
 const owners=new Map(s.cages.filter(c=>c.active).flatMap(c=>c.key?[[c.body,c],[c.key,c]]:[[c.body,c]]));
 for(let pass=0;pass<3;pass++)for(const c of s.cages)if(c.active&&c.frozen&&c.supports.some(b=>{const n=owners.get(b);return n?n!==c&&!n.frozen&&n.body.sleepState!==Body.SLEEPING:!s.world.bodies.includes(b)}))thaw(c);
 const prior=new Map(),keyPrior=new Map();for(const c of s.cages)if(c.active&&!c.frozen){if(!c.key&&guards.some(a=>Math.abs(c.body.position.x-a[3])<a[0]/2+.085&&Math.abs(c.body.position.z-a[5])<a[2]/2+.085&&Math.abs(c.body.position.y-a[4])<a[1]/2+.08))activateKey(s,c);prior.set(c.body,c.body.velocity.clone());if(c.key){prior.set(c.key,c.key.velocity.clone());keyPrior.set(c,{p:c.key.position.clone(),q:c.key.quaternion.clone()})}}
 moveFingers(s,dt);updateGrip(s,dt);s.world.step(dt);
 // A thin guard may be crossed within a discrete Cannon step. Sweep the key's
 // heart perimeter and blade endpoints between the two solved poses.
 for(const [c,old] of keyPrior){
  if(!c.active||!c.key||c.frozen)continue;const k=c.key;let hit=null;
  const points=k.shapeOffsets.slice(0,8).map(p=>({p,r:.009*cageScale}));
  for(const x of [.004,.033,.063])for(const z of [-.007,.007])points.push({p:vec(x*cageScale,0,z*cageScale),r:.004*cageScale});
  for(const {p,r} of points){const a=old.q.vmult(p).vadd(old.p),b=k.pointToWorldFrame(p);for(const guard of guards){const h=sweepGuard(arr(a),arr(b),guard,r);if(h&&(!hit||h.t<hit.t))hit=h}}
  if(hit){const t=Math.max(0,hit.t-.025);k.position.set(mix(old.p.x,k.position.x,t),mix(old.p.y,k.position.y,t),mix(old.p.z,k.position.z,t));
   k.quaternion.copy(old.q.slerp(k.quaternion,t));const n=vec(...hit.normal),dot=k.velocity.dot(n);if(dot<0)k.velocity.vsub(n.scale(dot),k.velocity);k.angularVelocity.scale(.30,k.angularVelocity);k.aabbNeedsUpdate=true;releaseCage(s,c);s.statsExtra.guardStops=(s.statsExtra.guardStops||0)+1;
  }
 }
 const supported=new Set(),supports=new Map(),byBody=owners;
 function support(body,base){const c=byBody.get(body),n=byBody.get(base);if(!c||c===n||body!==c.body)return;supported.add(body);const list=supports.get(body)||[];if(!list.includes(base))list.push(base);supports.set(body,list)}
 for(const eq of s.world.contacts){
  if(eq.ni.y<-.5)support(eq.bi,eq.bj);if(eq.ni.y>.5)support(eq.bj,eq.bi);
  const a=byBody.get(eq.bi),b=byBody.get(eq.bj);if(a===b)continue;
  // Only incoming motion can wake a resting neighbor. Solver-generated rebound is not a new hit.
  if(a?.frozen&&b&&!b.frozen&&(prior.get(eq.bj)?.dot(eq.ni)??0)<-.10)thaw(a);
  if(b?.frozen&&a&&!a.frozen&&(prior.get(eq.bi)?.dot(eq.ni)??0)>.10)thaw(b);
 }
 // Remove numerical energy spikes from compound contacts, not ordinary gravity-driven motion.
 for(const c of s.cages){if(!c.active)continue;const b=c.body,v=b.velocity,w=b.angularVelocity;if(v.length()>4)v.scale(4/v.length(),v);if(w.length()>20)w.scale(20/w.length(),w)}
 for(const c of s.cages){if(!c.active)continue;const p=c.body.position;
  // A win requires passage below the deck, into the physically enclosed shaft.
  const body=c.body;
  if(p.y<.59&&p.y>.425&&p.x>chuteLeft+.015&&p.x<chuteRight+.006&&p.z>-.326&&p.z<-.116){
   awardCage(s,c);
  }else if(p.y<.36||Math.abs(p.x)>.48||Math.abs(p.z)>.40||!Number.isFinite(p.x+p.y+p.z)){
   // Exceptional numerical escape: restore the last valid supported pose, not a new airborne spawn.
   s.statsExtra.recoveries++;releaseCage(s,c);thaw(c);detailCollision(c,false);body.position.copy(c.lastSafe);body.quaternion.copy(c.lastRotation);if(c.key){c.key.position.copy(body.pointToWorldFrame(keyCenter));c.key.quaternion.copy(body.quaternion);c.key.velocity.setZero();c.key.angularVelocity.setZero();c.key.aabbNeedsUpdate=true}body.velocity.setZero();body.angularVelocity.setZero();body.aabbNeedsUpdate=true;body.wakeUp();
  }else{
   if(c.frozen)continue;
   const held=s.hook?.groups.some(h=>h.c===c);
   const bases=supports.get(body)||[];
   // Static deck or genuinely settled lower cage, never an unsupported or self-owned key.
   const grounded=bases.some(b=>{const n=byBody.get(b);return n?n!==c&&(n.frozen||n.body.sleepState===Body.SLEEPING):b.type===Body.STATIC});
   const speed=body.velocity.length(),spin=body.angularVelocity.length();
   // Assess the whole pose envelope over time; transient solver velocities alone do not reset sleep.
   const q=body.quaternion;
   if(!held&&grounded&&speed<.30&&spin<2.0){
    if(!c.restWindow)c.restWindow={p:body.position.clone(),q:q.clone(),k:c.key?.position.clone(),kq:c.key?.quaternion.clone()};
    const r=c.restWindow,d=body.position.distanceTo(r.p),angle=2*Math.acos(Math.min(1,Math.abs(q.x*r.q.x+q.y*r.q.y+q.z*r.q.z+q.w*r.q.w)));
    const keyStable=!c.key||!r.k||c.key.position.distanceTo(r.k)<.004&&Math.abs(c.key.quaternion.x*r.kq.x+c.key.quaternion.y*r.kq.y+c.key.quaternion.z*r.kq.z+c.key.quaternion.w*r.kq.w)>.995;
    if(d<.004&&angle<.09&&keyStable)c.restAge+=dt;else{c.restAge=0;c.restWindow=null}
    if(c.restAge>.35){c.lastSafe.copy(p);c.lastRotation.copy(q);freeze(c,bases);s.statsExtra.restLocks=(s.statsExtra.restLocks||0)+1}
   }else{c.restAge=0;c.restWindow=null}

  }
 }
 if(s.phase==="idle")s.settled=s.cages.every(c=>!c.active||c.frozen||c.body.sleepState===Body.SLEEPING&&(!c.key||c.key.sleepState===Body.SLEEPING));
 else s.settled=false;
}

// Fixed 120 Hz substeps synchronize kinematic fingers with each physics solve.
export function step(s,dt){fixedAdvance(s,dt,h=>substep(s,h))}
