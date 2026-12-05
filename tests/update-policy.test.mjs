import test from "node:test";import assert from "node:assert/strict";import {validRelease,shouldOffer,updateURL} from "../src/update-policy.js";
const current={version:"0.6.2",build:"abcdef"},remote={version:"0.6.3",build:"fedcba"};
test("notice is restricted to exploration",()=>{assert.ok(shouldOffer(current,remote,true));assert.equal(shouldOffer(current,remote,false),false)});
test("same build is ignored, same-version changed build is offered",()=>{assert.equal(shouldOffer(current,current,true),false);assert.ok(shouldOffer(current,{...current,build:"new"},true))});
test("bad metadata is ignored",()=>{for(const r of [null,{}, {version:"oops",build:"x"},{version:"1.0.0",build:"<script>"}])assert.equal(validRelease(r),false)});
test("reload preserves mobile compatibility and other query state",()=>{const u=new URL(updateURL("https://example.test/?compat=1&foo=bar#game",remote));assert.equal(u.searchParams.get("compat"),"1");assert.equal(u.searchParams.get("foo"),"bar");assert.equal(u.searchParams.get("v"),remote.version);assert.equal(u.searchParams.get("build"),remote.build);assert.equal(u.hash,"#game")});
