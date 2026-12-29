import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const src=fs.readFileSync('engine/pokemon-overlay.js','utf8')
const hooks={},listeners={},win={},draws=[],img={},styles={setProperty(){}},classes=new Set()
let time=10000,mounted=false
class Img{naturalWidth=100}
const ctx=new Proxy({drawImage(img,...args){assert(args.every(Number.isFinite));draws.push(args)}},{get:(o,k)=>o[k]||(()=>{})})
const buddy={offsetHeight:166,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(){}},style:{},querySelector:()=>img,addEventListener:(k,f)=>hooks[k]=f}
const canvas={clientWidth:640,clientHeight:196,getContext:()=>ctx}
const stage={dataset:{},style:styles,querySelector:q=>q.endsWith('buddy')?buddy:q.endsWith('canvas')?canvas:null}
const host={classList:{add(){},remove(){}},isConnected:true,style:styles,querySelector:()=>mounted?stage:null,appendChild(){mounted=true},contains:()=>true}
const doc={querySelectorAll:()=>[],querySelector:()=>host,createElement:()=>stage,addEventListener:(k,f)=>listeners[k]=f}
const code=src.slice(0,src.indexOf('  if (document.readyState'))+`
activeKey='ash';ensureMounted();bindTriggers()
window.test={tickFrame,change(k){activeKey=k;ensureMounted()},get pose(){return currentPoseName},get mode(){return ninja?.mode},get frame(){return ninja?.frame},get shot(){return !!customCast},pack:THEMES.ash}
})();`
new Function('window','document','Image','localStorage','Date','requestAnimationFrame','setTimeout',code)(win,doc,Img,{getItem:()=>null},{now:()=>time},()=>1,()=>1)
const api=win.test
function tick(n){for(let i=0;i<n;i++){time+=1000/60;api.tickFrame()}}
function full(){
 let frames=[],poses=[]
 draws.length=0
 for(let i=0;i<297;i++){tick(1);if(api.frame!=null)frames.push(Math.floor(api.frame));poses.push(api.pose)}
 assert(poses.includes('charge')&&poses.includes('cast')&&poses.at(-1)==='idle')
 assert(frames.includes(82)&&frames.includes(88));assert(!api.shot&&api.mode==='idle')
 assert(draws.some(d=>d[2]===240))
}
const target={tagName:'TEXTAREA',value:'hello'}
listeners.input({target});tick(65);assert.equal(api.pose,'charge')
listeners.keydown({target,key:'Enter'});full()
hooks.click({stopPropagation(){}});full()
for(let i=0;i<10;i++){listeners.input({target});tick(20)}
assert(api.frame>=64&&api.frame<112);listeners.click({target:{closest:()=>({type:'submit',getAttribute:()=>''})}});full()
listeners.input({target});tick(360);assert.equal(api.pose,'idle')
listeners.input({target});tick(20);api.change('moo');tick(1);assert(!classes.has('ash-action'));api.change('ash');tick(260)
for(const [k,n] of Object.entries({idle:48,charge:48,cast:1})){
 const b=Buffer.from(api.pack.poses[k].src.split(',')[1],'base64')
 const m=await sharp(b).metadata();assert.equal(m.pages||1,n);assert(m.hasAlpha)
 const pixels=await sharp(b,{animated:true}).ensureAlpha().raw().toBuffer()
 for(let f=0;f<n;f++){
 let bot=0,edges=0
 for(let i=0;i<240*232;i++)if(pixels[4*(f*240*232+i)+3]>125){
 bot=Math.floor(i/240);if(i%240==0||i%240===239||bot===0)edges++
 }
 assert(bot>=225&&bot<231&&edges===0,[k,bot,edges].join(' '))
 }
}
for(let branch=0;branch<4;branch++){
 for(let r=0;r<80;r++){listeners.input({target});tick(12)}
 assert.equal(api.mode,'hold')
 assert.equal(api.shot,false)
 let count=0
 while(Math.floor((api.frame-64)/12)!==branch&&count++<110)tick(1)
 assert(count<110)
 listeners.keydown({target,key:'Enter'});full()
}
console.log('PASS 4 x 16-second charge and release at all four phases')
console.log('PASS: type, Enter, idle click, held charge, submit, cancel, switch themes, alpha & baseline')
