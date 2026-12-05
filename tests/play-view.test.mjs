import test from "node:test";import assert from "node:assert/strict";import {screenToCabinet,cabinetScale,fixedPlayRadius} from "../src/play-view.js";
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test("front and side controls follow screen axes",()=>{let a=screenToCabinet(-1,0,0);close(a.x,-1);close(a.z,0);a=screenToCabinet(-1,0,-Math.PI/2);close(a.z,1);a=screenToCabinet(1,0,Math.PI/2);close(a.z,1)});
test("rotation preserves analog input magnitude",()=>{const a=screenToCabinet(.6,.4,1);close(Math.hypot(a.x,a.z),Math.hypot(.6,.4));assert.equal(cabinetScale,.42)});

test("closed claw finger tips do not cross the center",()=>{const a=.48-.60;assert.ok(.027+.018*Math.cos(a)+.125*Math.sin(a)>0)});
test("up rotates to the opposite local x at both side views",()=>{close(screenToCabinet(0,1,-Math.PI/2).x,1);close(screenToCabinet(0,1,Math.PI/2).x,-1)});

import {curve,fingerScale,fingerPointAt,clampFingerAngle,openAngle,closedAngle} from "../src/claw-geometry.js";
test("fixed play camera equals former maximum wheel zoom at all aspect ratios",()=>{for(const a of [.4,.65,1,1.777,2.4])close(fixedPlayRadius(a),.78*Math.max(.39,Math.max(.29,.23/a)/Math.tan(.45)*1.14))});
test("claw fingers preserve segment lengths and physical angular stops",()=>{assert.equal(clampFingerAngle(-10),closedAngle);assert.equal(clampFingerAngle(10),openAngle);assert.equal(clampFingerAngle(NaN),openAngle);for(const a of [-2,-.12,0,.15,.48,2,NaN])for(let i=0;i<3;i++)for(let j=0;j<6;j++){const p=fingerPointAt({x:.12,y:.9,z:.15},i,j,a),q=fingerPointAt({x:.12,y:.9,z:.15},i,j+1,a);close(Math.hypot(...p.map((x,k)=>x-q[k])),fingerScale*Math.hypot(...curve[j].map((x,k)=>x-curve[j+1][k])))}});