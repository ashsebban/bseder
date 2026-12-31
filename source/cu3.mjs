import {b} from "./apptest.mjs";import fs from "fs";const ts=process.argv[2];
const p=await b.newPage({viewport:{width:720,height:720}});p.on("pageerror",x=>console.log("PAGE",String(x)));await p.goto("file:///home/claude/logo/"+process.argv[3]+".html");fs.rmSync(process.argv[3],{recursive:true,force:true});fs.mkdirSync(process.argv[3]);
const [len,T]=await p.evaluate(()=>[LEN,window.T]);console.log("len",len,JSON.stringify(T));const L=ts==="film"?Array.from({length:Math.ceil(len*.06)+1},(_,i)=>i*1000/60):Array.from({length:27},(_,i)=>i*len/26);
for(let i=0;i<L.length;i++){await p.evaluate(t=>frame(t),L[i]);await p.screenshot({path:`${process.argv[3]}/${String(i).padStart(3,"0")}.png`});}await b.close();
