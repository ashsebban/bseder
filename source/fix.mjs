import {b,open,URL_} from "./apptest.mjs";import fs from "fs";
const p=await open({logo:"luchos",opening:"off"});await p.goto(URL_);await p.waitForSelector(".beseder-nav-mark svg");await p.waitForTimeout(1200);await p.evaluate(bb=>{const at=(e,o)=>{for(const k in o)e.setAttribute(k,o[k])};self.fix=(c,l)=>{const q=s=>[...c.querySelectorAll(s)];
 if(l==="luchos"){q("linearGradient[id$=-line] stop").forEach((x,i)=>{x.style.stopColor=i?"#9C8250":"#B49A66";x.setAttribute("stop-color",i?"#9C8250":"#B49A66")});q("rect.logo-write").forEach(r=>at(r,{height:11,y:+r.getAttribute("y")-.9,rx:5.5}))}
 
 if(l==="sunset"){q(".logo-sunrise circle").forEach(x=>at(x,{r:18.5}));q(".logo-glow").forEach(x=>at(x,{r:41}))}
 if(l==="big-be"){q("path").forEach(x=>{let d=x.getAttribute("d");for(const k in bb)d=d.split(k).join(bb[k]);x.setAttribute("d",d)});q("circle").forEach(x=>at(x,{r:+x.getAttribute("r")*1.48,cy:112.2,cx:76}))}}},JSON.parse(fs.readFileSync("bb.json")));
for(const l of ["big-be","luchos","six-checks","sunset","clean-up"]){await p.evaluate(l=>{const k="beseder.logo-test.v1",s=JSON.parse(localStorage[k]);s.logo=l;s.colors="own";localStorage[k]=JSON.stringify(s);window.dispatchEvent(new StorageEvent("storage",{key:k}))},l);await p.waitForTimeout(250);
 await p.evaluate(l=>{const e=document.querySelector(".beseder-nav-mark svg");const h=document.createElement("div");h.id="shot";h.style.cssText="position:fixed;inset:0;z-index:99999;background:#DDE5F3;display:grid;place-items:center";const c=e.cloneNode(true);self.fix(c,l);c.style.width=c.style.height="300px";c.setAttribute("width",300);c.setAttribute("height",300);h.append(c);document.body.append(h)},l);
 const box=await (await p.$("#shot svg")).boundingBox();await p.screenshot({path:`fix-${l}.png`,clip:{x:box.x,y:box.y,width:300,height:300}});await p.evaluate(()=>document.getElementById("shot").remove())}
await b.close();
