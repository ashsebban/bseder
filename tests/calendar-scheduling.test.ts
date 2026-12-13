import test from "node:test";
import assert from "node:assert/strict";
import { isScheduleTime, validateSchedule } from "../src/features/calendar/lib/schedule-rules";
import { layoutEvents } from "../src/features/calendar/lib/timeline-layout";

test("strict clock format and same-day duration",()=>{
  for(const value of ["24:00","12:60","1:30","12:30junk",null]) assert.equal(isScheduleTime(value),false);
  assert.equal(validateSchedule("23:30",30),null);
  assert.ok(validateSchedule("23:30",31));
  assert.ok(validateSchedule("12:00",4));
  assert.ok(validateSchedule("12:00",15.5));
  assert.equal(validateSchedule("00:00",1440),null);
});
test("connected overlaps use consistent widths and independent events use full width",()=>{
 const layout=layoutEvents([{id:"a",startMins:480,endMins:540},{id:"b",startMins:500,endMins:560},{id:"c",startMins:545,endMins:590},{id:"d",startMins:600,endMins:630}]);
 assert.deepEqual(layout.get("a"),{colIdx:0,totalCols:2});
 assert.deepEqual(layout.get("b"),{colIdx:1,totalCols:2});
 assert.deepEqual(layout.get("c"),{colIdx:0,totalCols:2});
 assert.deepEqual(layout.get("d"),{colIdx:0,totalCols:1});
});
test("three simultaneous events have distinct columns; adjacent ones do not overlap",()=>{
 const layout=layoutEvents([{id:"a",startMins:100,endMins:150},{id:"b",startMins:100,endMins:150},{id:"c",startMins:100,endMins:150},{id:"d",startMins:150,endMins:160}]);
 assert.equal(new Set(["a","b","c"].map(id=>layout.get(id)?.colIdx)).size,3);
 assert.equal(layout.get("a")?.totalCols,3);
 assert.equal(layout.get("d")?.totalCols,1);
});
