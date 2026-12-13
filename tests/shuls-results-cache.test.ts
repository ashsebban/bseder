import test from "node:test";
import assert from "node:assert/strict";
import {ageShulGroups} from "../src/features/shuls/lib/shuls-results-cache";
import type {ShulGroup} from "../src/features/shuls/types/minyan";
const group:ShulGroup={shulId:"1",shulName:"Example",address:"Example",lat:40,lng:-74,distanceMiles:0.1,nusach:"custom",occurrences:[{key:"1-mincha-14:30",shulId:"1",shulName:"Example",address:"Example",lat:40,lng:-74,distanceMiles:0.1,nusach:"custom",prayer:"mincha",time:"14:30",minutesUntil:15}]};
test("cached countdown ages by elapsed time, not browser timezone",()=>{assert.equal(ageShulGroups([group],0,120000)[0]?.occurrences[0]?.minutesUntil,13);assert.equal(group.occurrences[0]?.minutesUntil,15);});
test("past minyan stays past instead of wrapping to tomorrow",()=>{assert.equal(ageShulGroups([group],0,1200000)[0]?.occurrences[0]?.minutesUntil,-5);});
