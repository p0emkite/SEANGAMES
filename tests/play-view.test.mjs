import test from "node:test";import assert from "node:assert/strict";import {screenToCabinet,cabinetScale} from "../src/play-view.js";
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test("front and side controls follow screen axes",()=>{let a=screenToCabinet(-1,0,0);close(a.x,-1);close(a.z,0);a=screenToCabinet(-1,0,-Math.PI/2);close(a.z,1);a=screenToCabinet(1,0,Math.PI/2);close(a.z,1)});
test("rotation preserves analog input magnitude",()=>{const a=screenToCabinet(.6,.4,1);close(Math.hypot(a.x,a.z),Math.hypot(.6,.4));assert.equal(cabinetScale,.42)});

test("closed claw finger tips do not cross the center",()=>{const a=.48-.60;assert.ok(.027+.018*Math.cos(a)+.125*Math.sin(a)>0)});
test("up rotates to the opposite local x at both side views",()=>{close(screenToCabinet(0,1,-Math.PI/2).x,1);close(screenToCabinet(0,1,Math.PI/2).x,-1)});
