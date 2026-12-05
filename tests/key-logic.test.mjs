import test from "node:test";
import assert from "node:assert/strict";
import {newRound,start,advance,aim,bounds} from "../src/key-logic.js";
const run=s=>{for(let i=0;i<300&&s.phase!=="idle";i++)advance(s,.025);assert.equal(s.phase,"idle")};
test("centered grab awards exact number once",()=>{const s=newRound([1,2,3,4,5,6]);s.x=s.cages[1].x;s.z=s.cages[1].z;assert.equal(start(s),true);assert.equal(start(s),false);run(s);assert.equal(s.won,2);assert.equal(s.cages[1].active,false);s.x=0;s.z=.02;start(s);run(s);assert.equal(s.won,null)});
test("edge grab slips without awarding key",()=>{const s=newRound([7,8,9,10,11,12]);s.x=.085;s.z=.02;start(s);run(s);assert.equal(s.won,null);assert.equal(s.cages.filter(c=>c.active).length,6);assert.match(s.notice,/미끄러/);assert.equal(s.cages[1].y,.767)});
test("empty grab returns home",()=>{const s=newRound([1,2,3,4,5,6]);s.x=-.3;s.z=-.24;start(s);run(s);assert.equal(s.won,null);assert.equal(s.x,0);assert.equal(s.z,0)});
test("aim is clamped and busy rounds cannot be moved",()=>{const s=newRound([1]);aim(s,10,10,10);assert.equal(s.x,bounds.x);assert.equal(s.z,bounds.z);start(s);aim(s,-1,-1,1);assert.equal(s.x,bounds.x)});
