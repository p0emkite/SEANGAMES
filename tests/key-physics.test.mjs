import test from "node:test";import assert from "node:assert/strict";
import {makePhysics,purchase,start,step,aim,bounds,chute,finishGrip} from "../src/key-physics.js";
test("simulated packages grant the correct credits and consume exactly one per attempt",()=>{const s=makePhysics([1]);assert.equal(start(s),false);for(const n of [1,3,6,12])assert.equal(purchase(s,n),true);assert.equal(purchase(s,2),false);assert.equal(s.credits,22);assert.equal(start(s),true);assert.equal(s.credits,21);assert.equal(start(s),false)});
test("cages are actual compound bodies with attached key collision shapes",()=>{const s=makePhysics([1,2]);assert.equal(s.cages.length,2);assert.equal(s.cages[0].body.shapes.length,28);assert.equal(s.cages[0].body.shapes[0].collisionFilterMask,33);assert.equal(s.cages[0].body.shapes[1].collisionFilterMask,26);assert.ok(s.cages[0].body.mass>.009&&s.cages[0].body.mass<.016);assert.notEqual(s.cages[0].body.mass,s.cages[1].body.mass);aim(s,5,-5,5);assert.equal(s.x,bounds.x);assert.equal(s.z,-bounds.z)});
test("a cage falling into the chute is awarded once, not by claw distance",()=>{const s=makePhysics([1]);const c=s.cages[0];c.body.position.set(chute.x,.55,chute.z);c.body.velocity.set(0,-.2,0);c.body.aabbNeedsUpdate=true;step(s,1/60);assert.deepEqual(s.won,[1]);assert.equal(c.active,false);step(s,1/60);assert.deepEqual(s.won,[1])});
test("gravity settles a cage onto the tray rather than awarding it",()=>{const s=makePhysics([1]);const b=s.cages[0].body;b.position.set(.1,.96,.15);b.aabbNeedsUpdate=true;for(let i=0;i<100;i++)step(s,1/60);assert.ok(Number.isFinite(b.position.y));assert.ok(b.position.y>.69&&b.position.y<.82);assert.equal(s.won.length,0)});

test("settled cage is not continuously reawakened by stationary claw",()=>{const s=makePhysics([1]);for(let i=0;i<240;i++)step(s,1/60);const b=s.cages[0].body;assert.ok(b.velocity.length()<.08);assert.ok(b.angularVelocity.length()<.2)});

test("articulated three fingers have multiple physical contact points",()=>{const s=makePhysics([1]);assert.equal(s.fingers.length,3);assert.equal(s.fingers[0].length,5);assert.equal(s.angles.length,3)});

test("idle pile remains stationary after settling",()=>{const s=makePhysics([1,2,3]);for(let i=0;i<360;i++)step(s,1/60);const poses=s.cages.map(c=>c.body.position.clone());for(let i=0;i<120;i++)step(s,1/60);for(let i=0;i<poses.length;i++)assert.ok(poses[i].distanceTo(s.cages[i].body.position)<.008)});
test("separate contact layers let fingers enter the lattice without striking the solid proxy",()=>{const s=makePhysics([1]);const b=s.cages[0].body,tip=s.fingers[0][0].shapes[0];assert.equal(b.shapes[0].collisionFilterMask&tip.collisionFilterGroup,0);assert.ok(b.shapes[1].collisionFilterMask&tip.collisionFilterGroup)});

test("key collisions do not duplicate bulk cage contacts",()=>{const s=makePhysics([1]);assert.equal(s.cages[0].body.shapes[25].collisionFilterMask,2)});

test("distinct inserted fingers may hold separate cages under one force budget",()=>{const s=makePhysics([1,2]);s.fingerContacts=s.cages.map((c,i)=>({c,i,j:6,p:c.body.position.vsub(c.body.position),kind:"hole",under:true}));finishGrip(s);assert.equal(s.hook.groups.length,2);assert.equal(s.anchors.length,2);assert.ok(s.hook.budget<=.83);assert.equal(s.statsExtra.multi,2)});

test("retained key is a separate articulated rigid body with conserved total mass",()=>{const s=makePhysics([1]);const c=s.cages[0];const mass=c.body.mass;s.fingerContacts=[{c,i:0,j:6,p:c.body.position.vsub(c.body.position),kind:"hole",under:true}];finishGrip(s);assert.ok(c.key&&c.keyJoint);assert.ok(Math.abs(c.body.mass+c.key.mass-mass)<1e-8);assert.equal(c.key.shapes.length,9)});
