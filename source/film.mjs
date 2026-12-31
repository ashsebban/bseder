// all seven side by side, at exact times, for a film
import {b,open,URL_} from "./apptest.mjs";
import fs from "fs";fs.mkdirSync("film",{recursive:true});
for(const id of "rimon,be-seder,six-checks,clean-up,sunset,luchos,big-be".split(",")){const p=await open({logo:id});await p.addInitScript(()=>{const s=JSON.parse(localStorage["beseder.logo-test.v1"]);s.colors="own";localStorage["beseder.logo-test.v1"]=JSON.stringify(s)});await p.addInitScript(()=>{const o=window.setTimeout;window.setTimeout=(f,t,...a)=>t>=2000&&t<=3700?0:o(f,t,...a)});await p.goto(URL_);await p.waitForSelector('[data-play]');
 await p.evaluate(()=>{window.__a=document.getAnimations().filter(a=>a.effect?.target?.closest?.('[data-play]'));__a.forEach(a=>a.pause());document.querySelectorAll('.logo-arrive').forEach(e=>e.style.animation='none');document.querySelectorAll('.logo-word').forEach(e=>e.style.display='none')});
 const bx=await p.locator(".logo-arrive").boundingBox();
 for(let f=0;f<=105;f++){await p.evaluate(t=>__a.forEach(a=>{a.currentTime=t}),f*1000/30);await p.screenshot({path:`film/${id}-${f}.png`,clip:{x:Math.round(bx.x)-4,y:Math.round(bx.y)-4,width:188,height:188}});}
 await p.context().close();}
await b.close();
