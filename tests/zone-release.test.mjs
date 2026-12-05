import test from "node:test";import assert from "node:assert/strict";
import {zoneOpening} from "../src/grip-quality.js";
import {makePhysics,prepareCabinet,purchase,start,step,finishGrip,updateZoneDrop} from "../src/key-physics.js";
const all=Array.from({length:30},(_,i)=>i);
test("weak catch relaxes gradually without stopping transfer",()=>{const s=makePhysics(Array.from({length:25},(_,i)=>i+1),{gripStrength:100,pityEvery:0,dropCells:all});prepareCabinet(s);s.x=0;s.z=.01;purchase(s,1);start(s);let previous=null,frames=0,opening=false,openingMoved=0;for(let i=0;i<900;i++){step(s,1/120);if(s.phase==="transfer"&&s.zoneDrop&&!s.zoneDrop.done){const d=s.zoneDrop;frames++;if(previous&&Math.hypot(s.x-previous.x,s.z-previous.z)>1e-6)openingMoved++;if(s.angles.some((a,j)=>a>d.angles[j]+.001))opening=true;previous={x:s.x,z:s.z}}}assert.ok(frames>10);assert.ok(opening);assert.ok(openingMoved>=frames-1);assert.equal(s.won.length,0);assert.equal(s.phase,"idle");assert.equal(s.statsExtra.recoveries,0)});
test("opening curve begins and ends smoothly",()=>{assert.equal(zoneOpening(0),0);assert.equal(zoneOpening(.32),1);assert.ok(zoneOpening(.08)<.25);assert.ok(zoneOpening(.24)>.75)});


test("all retained groups relax in selected zone regardless of legacy perfect flag",()=>{const s=makePhysics([1,2],{gripStrength:100,pityEvery:0,dropCells:all});s.x=0;s.z=0;s.fingerContacts=s.cages.map((c,i)=>({c,i,j:6,p:c.body.position.vsub(c.body.position),kind:"hole",under:true}));finishGrip(s);s.angles.fill(-.12);s.hook.groups[0].perfect=true;for(let i=0;i<50;i++)updateZoneDrop(s,1/120);assert.equal(s.hook,null);assert.ok(s.angles.every(a=>a>-.12));assert.equal(s.statsExtra.zoneReleases,1)});
