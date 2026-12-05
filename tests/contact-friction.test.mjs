import test from "node:test";import assert from "node:assert/strict";
import {makePhysics,prepareCabinet,step,fingerTip,finishGrip} from "../src/key-physics.js";
import {cageScale} from "../src/cage-geometry.js";
test("both cabinets begin at an already settled supported pose",()=>{
 for(const offset of [0,25]){
  const s=makePhysics(Array.from({length:25},(_,i)=>offset+i+1));assert.ok(prepareCabinet(s));assert.equal(s.cages.filter(c=>c.frozen).length,25);
  const poses=s.cages.map(c=>({p:c.body.position.clone(),q:c.body.quaternion.clone()}));
  for(let i=0;i<180;i++){step(s,1/60);for(const [j,c] of s.cages.entries()){const q=c.body.quaternion,r=poses[j];assert.ok(c.body.position.distanceTo(r.p)<1e-8);assert.ok(Math.abs(q.x*r.q.x+q.y*r.q.y+q.z*r.q.z+q.w*r.q.w)>.999999);assert.ok(c.supports.length>0&&c.supports.every(b=>s.world.bodies.includes(b)))}}
  assert.equal(s.statsExtra.recoveries,0);
 }
});
test("contact patch dissipates horizontal motion and spin on the deck",()=>{
 for(const v of [.2,.4,.6,1]){
  const s=makePhysics([1]),b=s.cages[0].body;b.position.set(.12,.744,.12);b.quaternion.set(0,0,0,1);b.velocity.set(v,0,0);b.angularVelocity.set(0,5,0);b.aabbNeedsUpdate=true;
  const p=b.position.clone(),q=b.quaternion.clone();
  for(let i=0;i<240;i++){step(s,1/120);assert.ok(b.position.distanceTo(p)<.020);const r=b.quaternion;assert.ok(Math.abs(r.x*q.x+r.y*q.y+r.z*q.z+r.w*q.w)>.98)}
  assert.ok(s.settled);assert.equal(s.statsExtra.recoveries,0);
 }
});
test("a shallow one-finger aperture engagement transmits less force than a deep one",()=>{
 function budget(depth){
  const s=makePhysics([1]),c=s.cages[0];c.body.position.set(0,.755,.10);c.body.quaternion.set(0,0,0,1);
  s.x=0;s.z=.10;s.y=.85;const relative=fingerTip(s,0).x;
  s.x=.0525*cageScale-depth-relative;
  const p=c.body.position.vsub(c.body.position);s.fingerContacts=[{c,i:0,j:6,p,angle:s.angles[0],kind:"hole",under:true,entry:{axis:0,sign:1}}];
  finishGrip(s);return s.hook.budget;
 }
 const shallow=budget(.003),deep=budget(.017);assert.ok(shallow>0&&shallow<deep*.5);assert.ok(deep>.28);
});
