import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const s=fs.readFileSync('engine/pokemon-overlay.js','utf8')
const code=s.slice(0,s.indexOf("  if (document.readyState"))+`
const buddyMock={style:{},querySelector:()=>img,offsetWidth:91}
const img={src:THEMES.megaray.poses.idle.src}
currentAnchor={isConnected:true,querySelector:q=>q.endsWith('stage')?stage:null,classList:{add(){},remove(){}},style:{setProperty(){}}}
const stage={dataset:{pkmnKey:'megaray'},querySelector:q=>q.endsWith('buddy')?buddyMock:null}
canvas={clientWidth:640,clientHeight:196}
ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})})
resizeCanvas=()=>{}
ensureMounted=()=>{}
activeKey='megaray'
window.test={tickFrame,onTypingPulse,castSignatureMove,img,pack:THEMES.megaray,order:ORDER}
})();`
let time=10000
let win={}
new Function('window','document','Image','localStorage','Date','requestAnimationFrame','setTimeout',code)(win,{querySelectorAll:()=>[]},class {},{getItem:()=>null},{now:()=>time},()=>1,()=>1)
const api=win.test
for(const effect of ['ascent','beam','projectile']){
 api.pack.effect=effect
 for(const [state,dt] of [['idle',1000],['charge',20],['cast',20],['cast',630],['idle',230]]){
 time+=dt
 if(state==='charge')api.onTypingPulse()
 if(state==='cast'&&dt===20)api.castSignatureMove()
 api.tickFrame()
 const actual=effect==='ascent'&&state==='cast'&&dt===20?'charge':effect==='ascent'&&state==='charge'?'fly':state;assert.equal(api.img.src===api.pack.poses[actual].src,true,state)
 }
}
for(const [k,n] of Object.entries({idle:40,charge:32,cast:16,fly:60})){
 const m=await sharp(Buffer.from(api.pack.poses[k].src.split(',')[1],'base64')).metadata()
 assert.equal(m.pages||1,n);assert(m.hasAlpha)
}
console.log('PASS',api.order)




