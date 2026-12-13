import test from "node:test";
import assert from "node:assert/strict";
import {monthWeekEvents,compactHebrewDate,monthHebrewMonths,monthEventLanes,monthCellHebrewLabel} from "../src/features/calendar/lib/month-display";
import type {CalendarDay} from "../src/features/calendar/types/calendar";
const day=(n:number,holidays:string[]=[],inCurrentPeriod=true):CalendarDay=>({iso:"2026-12-"+n,date:new Date(2026,11,n),dayNumber:n,inCurrentPeriod,isToday:false,isSelected:false,isWeekend:false,metadata:{holidays,hebrewDateLabel:"כ׳ כסלו"}});
test("holiday ranges use contiguous actual dates and exclude hidden adjacent days",()=>{const days=[day(1,["Chanukah: 1 Candle"],false),day(2,["Chanukah: 2 Candles"]),day(3,["Chanukah: 3 Candles"]),day(4),day(5,["Chanukah: 5 Candles"])];assert.deepEqual(monthWeekEvents(days,false),[{label:"Chanukah",start:1,end:2},{label:"Chanukah",start:4,end:4}]);});
test("compact Hebrew and month context use metadata",()=>{assert.equal(compactHebrewDate("כ׳ כסלו"),"כ׳");assert.equal(monthHebrewMonths({monthLabel:"December",weeks:[{key:"w",label:"w",days:[day(1),{...day(2),metadata:{hebrewDateLabel:"א׳ טבת"}}]}]}),"כסלו – טבת");});

test("overlapping holiday ranges have separate lanes with correct spans",()=>{const events=[{label:"Chanukah",start:0,end:6},{label:"Rosh Chodesh",start:4,end:5},{label:"Fast",start:6,end:6}];assert.deepEqual(monthEventLanes(events),[[events[0]],[events[1],events[2]]]);});
test("first visible date and Hebrew month boundary show full date",()=>{const days=[day(1,[],false),day(2),day(3),{...day(4),metadata:{hebrewDateLabel:"א׳ טבת"}}];assert.equal(monthCellHebrewLabel(days,1,false),"כ׳ כסלו");assert.equal(monthCellHebrewLabel(days,2,false),"כ׳");assert.equal(monthCellHebrewLabel(days,3,false),"א׳ טבת");});
