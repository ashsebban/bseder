import test from "node:test";
import assert from "node:assert/strict";
import { parseGoDavenV2Response, mapGoDavenNusach, type GoDavenV2Shul } from "../src/features/shuls/lib/godaven-v2-parser";
const shul:GoDavenV2Shul={id:1,name:"Example Shul",formatted_address:"Example",distance:0.3,location_point:{type:"Point",coordinates:[-74,40]},todays_time:"08:30:00",type:"shachris"};
const parse=(shuls:GoDavenV2Shul[],now=0,wrap=true)=>parseGoDavenV2Response({total:shuls.length,num_of_pages:1,shuls},now,wrap);
test("unknown nusach is not mislabeled Ashkenaz",()=>{assert.equal(mapGoDavenNusach(undefined),"custom");assert.equal(mapGoDavenNusach("unknown"),"custom");assert.equal(mapGoDavenNusach("Ashkenaz"),"ashkenaz");});
test("invalid schedules and coordinates are rejected without discarding valid rows",()=>{const rows=parse([shul,{...shul,type:"unknown"},{...shul,todays_time:"25:90:00"},{...shul,location_point:{type:"Point",coordinates:[-74,100]}}]);assert.equal(rows.length,1);assert.equal(rows[0]?.time,"08:30");});
test("historical Maariv does not incorrectly wrap to the next day",()=>{const late={...shul,type:"mariv",todays_time:"00:30:00"};assert.equal(parse([late],1260,false)[0]?.minutesUntil,-1230);assert.equal(parse([late],1260,true)[0]?.minutesUntil,210);});
