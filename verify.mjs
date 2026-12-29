import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=fs.readFileSync('flight.js','utf8')
for(const hz of [30,60,120]){
 let impacts=0
 const ctx=new Proxy({},{get:()=> (...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a))}})
 const run=new Function('ctx','Image','packs','rings','spawnBurst','let rage=0;'+code+';return (now,r,b,fx)=>{rage=r;flyMega(now,520,b,fx);return serpent}')(ctx,class{naturalWidth=1420},{},[],()=>impacts++)
 const fx={at:4000},buddy={style:{}}
 let s
 for(let i=0;i<6*hz;i++){
 const t=i*1000/hz
 s=run(t,t<4000?.65:0,buddy,t>=4000&&t<4800?fx:null)
 if(s)assert(Number.isFinite(s.p.x)&&s.p.y>=50&&s.p.y<=128)
 }
 assert.equal(s,null);assert.equal(impacts,1)
 console.log('PASS',hz)
}

