import test from "node:test";
import assert from "node:assert/strict";
import {clusterMapPoints,localMapZoom} from "../src/features/shuls/lib/map-layout";
test("dense map groups nearby anchors and preserves all shuls",()=>{
 const points=[{id:"a",x:0,y:0},{id:"b",x:15,y:4},{id:"c",x:100,y:100}];
 const clusters=clusterMapPoints(points,35);
 assert.equal(clusters.length,2);assert.deepEqual(clusters.flatMap(c=>c.points.map(p=>p.id)),["a","b","c"]);
});
test("separate pins at high zoom when anchors no longer collide",()=>{
 assert.equal(clusterMapPoints([{id:"a",x:0,y:0},{id:"b",x:70,y:0}],55).length,2);
});
test("wide search radius does not force a regional map",()=>{
 assert.equal(localMapZoom(5),15);assert.equal(localMapZoom(0.5),16);
});
