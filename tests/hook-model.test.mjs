import test from "node:test";import assert from "node:assert/strict";import {apertureCrossing,triangleQuality} from "../src/hook-model.js";import {makePhysics,purchase,start,step} from "../src/key-physics.js";
test("tip can cross an open cell but not a crossbar or outer edge",()=>{assert.ok(apertureCrossing([.06,.014,.014],[.015,.014,.014]));assert.equal(apertureCrossing([.06,0,.014],[.015,0,.014]),null);assert.equal(apertureCrossing([.06,.031,.014],[.015,.031,.014]),null)});
test("three distinct noncollinear contact points form a support triangle",()=>{assert.ok(triangleQuality([{p:[.02,0,0]},{p:[0,0,.02]},{p:[-.02,0,0]}])>.0001);assert.equal(triangleQuality([{p:[0,0,0]},{p:[.01,0,0]},{p:[.02,0,0]}]),0)});
test("actual Cannon draw lifts by at least one inserted hook across the alignment sweep",()=>{let lifted=0;for(const dx of [0,.012,-.012])for(const yaw of [0,.35,.70]){const s=makePhysics([1]),c=s.cages[0];c.body.position.set(0,.755,.10);c.body.quaternion.setFromEuler(0,yaw,0);c.body.aabbNeedsUpdate=true;for(let i=0;i<120;i++)step(s,1/60);s.x=c.body.position.x+dx;s.z=c.body.position.z;purchase(s,1);start(s);for(let i=0;i<400;i++)step(s,1/60);if(s.statsExtra.hole>0&&s.stats.peakLift>.04)lifted++}assert.ok(lifted>0)});

test("full 25-cage pile settles without visible drift in subsequent 3 seconds",()=>{const s=makePhysics(Array.from({length:25},(_,i)=>i+1));for(let i=0;i<600;i++)step(s,1/60);const poses=s.cages.map(c=>c.body.position.clone());for(let i=0;i<180;i++)step(s,1/60);assert.ok(s.cages.every((c,i)=>c.body.position.distanceTo(poses[i])<.008));assert.equal(s.statsExtra.recoveries,0)});

test("repeated aimed and missed draws leave supported cages and articulated keys stationary",()=>{
 const s=makePhysics(Array.from({length:25},(_,i)=>i+1));
 const run=n=>{for(let i=0;i<n;i++)step(s,1/60)};
 run(240);
 for(const [x,z] of [[0,.01],[-.32,.2],[.33,-.22],[.13,.14],[-.1,.01],[0,.23]]){
  s.x=x;s.z=z;purchase(s,1);assert.ok(start(s));run(450);
  const poses=s.cages.map(c=>({p:c.body.position.clone(),q:c.body.quaternion.clone(),k:c.key?.position.clone()}));
  for(let i=0;i<120;i++){
   run(1);
   for(const [j,c] of s.cages.entries()){
    if(!c.active)continue;
    const r=poses[j],q=c.body.quaternion;
    assert.ok(c.body.position.distanceTo(r.p)<.001);
    assert.ok(Math.abs(q.x*r.q.x+q.y*r.q.y+q.z*r.q.z+q.w*r.q.w)>.99995);
    if(c.key&&r.k)assert.ok(c.key.position.distanceTo(r.k)<.001);
   }
  }
  assert.equal(s.statsExtra.recoveries,0);
 }
 assert.ok(s.won.length>0&&s.won.length<6);
});
