import test from "node:test";
import assert from "node:assert/strict";
import {normalizeDevicePreferences,defaultDevicePreferences} from "../src/features/settings/lib/device-preferences";
test("device preferences keep explicit false values and validate allowed choices",()=>{const p=normalizeDevicePreferences({showNotes:false,shulsRadius:1,shulsStartView:"list",shulsSort:"soonest",shulsPrayer:"auto"});assert.equal(p.showNotes,false);assert.equal(p.shulsRadius,1);assert.equal(p.shulsStartView,"list");assert.equal(p.shulsSort,"soonest");assert.equal(p.shulsPrayer,"auto");});
test("invalid or missing device preferences use safe defaults",()=>{assert.deepEqual(normalizeDevicePreferences(null),defaultDevicePreferences);assert.deepEqual(normalizeDevicePreferences({shulsRadius:200,showNotes:"false",shulsNusach:"unknown"}),defaultDevicePreferences);});
