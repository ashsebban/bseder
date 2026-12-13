import test from "node:test";
import assert from "node:assert/strict";
import {pickMinyan,sortMinyanim,isSelectableMinyan} from "../src/features/shuls/lib/minyan-selection";
import type {MinyanOccurrence} from "../src/features/shuls/types/minyan";
const service=(key:string,time:string,minutesUntil:number):MinyanOccurrence=>({key,time,minutesUntil,shulId:"1",shulName:"Example",address:"Example",lat:40,lng:-74,nusach:"custom",prayer:"maariv",distanceMiles:0.5});
test("late-night Maariv stays in relative chronological order",()=>{const late=service("late","00:30",210),early=service("early","22:00",60);assert.deepEqual(sortMinyanim([late,early],0).map(o=>o.key),["early","late"]);assert.equal(pickMinyan([late,early],0)?.key,"early");});
test("preserve exact selection at identical times",()=>{const a=service("a","08:00",20),b=service("b","08:00",20);assert.equal(pickMinyan([a,b],0,"b")?.key,"b");assert.equal(pickMinyan([a],0,"b")?.key,"a");});
test("today falls back to most recent passed service and never allows adding historical dates",()=>{const a=service("a","08:00",-120),b=service("b","09:00",-60);assert.equal(pickMinyan([a,b],0)?.key,"b");assert.equal(isSelectableMinyan(a,-1),false);assert.equal(isSelectableMinyan(service("c","09:00",-3),0),true);});
test("future dates use the earliest clock time",()=>{const a=service("a","08:00",500),b=service("b","09:00",20);assert.equal(pickMinyan([b,a],1)?.key,"a");});
