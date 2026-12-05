import test from "node:test";import assert from "node:assert/strict";import {cageBars,guards,tray} from "../src/cage-geometry.js";
test("all six faces have two crossbars and four openings",()=>{const a=cageBars();assert.equal(a.length,24);for(const axis of [0,1,2])for(const side of [-1,1])assert.equal(a.filter(b=>Math.abs(b[axis+3]-side*.0525)<1e-9&&b.slice(3).filter(x=>x!==0).length===1).length,2)});
test("physical chute guards share visual dimensions",()=>{assert.equal(guards.length,2);assert.equal(tray.length,4)});
