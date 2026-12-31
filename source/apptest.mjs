import { chromium } from "/home/claude/bseder/node_modules/playwright/index.mjs";
export const URL_="http://localhost:3477/auth/theme-preview";
export const b=await chromium.launch({executablePath:"/usr/bin/google-chrome"});
export async function open({logo=null,opening="screen",admin=true,theme="Jerusalem",mode="light",w=390,h=844,reduced=false}={}){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,reducedMotion:reduced?"reduce":"no-preference",hasTouch:w<700,isMobile:w<700});
 await c.route("**/api/auth/session*",r=>r.fulfill({json:{user:{id:"u1",name:"Asher",email:"a@b.c",isAdmin:admin},expires:"2099-01-01T00:00:00Z"}}));
 await c.addInitScript(([l,o,t,m])=>{if(!sessionStorage.seed){sessionStorage.seed=1;if(l)localStorage.setItem("beseder.logo-test.v1",JSON.stringify({logo:l,opening:o}));localStorage.setItem("beseder.appearance.v1",JSON.stringify({theme:t,mode:m}));}},[logo,opening,theme,mode]);
 const p=await c.newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(String(e).slice(0,300)));p.on("console",m=>{if(m.type()==="error")p.errs.push(m.text().slice(0,300));});
 return p;}
