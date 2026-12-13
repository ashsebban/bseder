import test from "node:test";
import assert from "node:assert/strict";
import {consolidateShuls,isSavedShul} from "../src/features/shuls/lib/consolidate-shuls";
import type {ShulGroup,MinyanOccurrence} from "../src/features/shuls/types/minyan";
const make=(id:string,name:string,time?:string,overrides:Partial<ShulGroup>={}):ShulGroup=>{
 const base:ShulGroup={shulId:id,shulName:name,address:"353 W 84th St, New York, NY 10024, USA",lat:40.788,lng:-73.981,nusach:"custom",distanceMiles:0.42,occurrences:[],...overrides};
 if(time)base.occurrences=[{...base,key:id+"-shacharit-"+time,prayer:"shacharit",time,minutesUntil:120} as MinyanOccurrence];
 return base;
};
test("screenshot aliases become one shul with both original service records",()=>{
 const groups=consolidateShuls([make("3","Cong. Bnai Israel Chaim","08:30"),make("2","Cong. Bnei Israel Chaim"),make("1","Congregation Bnei Israel Chaim","08:06")]);
 assert.equal(groups.length,1);
 assert.deepEqual(groups[0]?.sourceShulIds,["1","2","3"]);
 assert.equal(groups[0]?.shulName,"Congregation Bnei Israel Chaim");
 assert.deepEqual(groups[0]?.occurrences.map(o=>o.time),["08:06","08:30"]);
 assert.deepEqual(groups[0]?.occurrences.map(o=>o.shulId),["1","3"]);
 assert.equal(isSavedShul(groups[0]!,new Set(["3"])),true);
});
test("same building does not merge distinct congregations or incompatible traditions",()=>{
 const a=make("1","Cong. Bnei Israel Chaim","08:06",{nusach:"ashkenaz"});
 assert.equal(consolidateShuls([a,make("2","Another Congregation","08:06")]).length,2);
 assert.equal(consolidateShuls([a,make("2","Congregation Bnai Israel Chaim","08:06",{nusach:"sfard"})]).length,2);
 assert.equal(consolidateShuls([a,make("2","Congregation Bnai Israel Chaim","08:06",{lat:40.8})]).length,2);
});
test("duplicate time is displayed once and consolidation is idempotent",()=>{
 const grouped=consolidateShuls([make("2","Cong. Bnei Israel Chaim","08:06"),make("1","Congregation Bnei Israel Chaim","08:06")]);
 assert.equal(grouped[0]?.occurrences.length,1);
 assert.deepEqual(consolidateShuls(grouped),grouped);
});
