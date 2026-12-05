import test from "node:test";
import assert from "node:assert/strict";
import {newRound,start,advance,aim,bounds,chute,restY} from "../src/key-logic.js";
const run=s=>{for(let i=0;i<300&&s.phase!=="idle";i++)advance(s,.025);assert.equal(s.phase,"idle")};
const numbers=first=>Array.from({length:25},(_,i)=>first+i);
test("all fifty numbered keys can be won exactly once",()=>{for(const first of [1,26]){const s=newRound(numbers(first));for(const c of s.cages){s.x=c.x;s.z=c.z;assert.equal(start(s),true);assert.equal(start(s),false);run(s);assert.equal(s.won,c.number);assert.equal(c.active,false)}assert.equal(start(s),false)}});
test("edge grab slips without awarding key",()=>{const s=newRound(numbers(1));s.x=s.cages[0].x+.038;s.z=s.cages[0].z;start(s);run(s);assert.equal(s.won,null);assert.equal(s.cages.filter(c=>c.active).length,25);assert.match(s.notice,/미끄러/);assert.equal(s.cages[0].y,restY)});
test("empty grab returns home",()=>{const s=newRound(numbers(26));s.x=chute.x;s.z=chute.z;start(s);run(s);assert.equal(s.won,null);assert.equal(s.x,0);assert.equal(s.z,0)});
test("aim is clamped and busy rounds cannot be moved",()=>{const s=newRound([1]);aim(s,10,10,10);assert.equal(s.x,bounds.x);assert.equal(s.z,bounds.z);start(s);aim(s,-1,-1,1);assert.equal(s.x,bounds.x)});
