import sharp from 'sharp'
import assert from 'node:assert/strict'
import {ribbon} from './body.mjs'
import {motion,renderActor} from './rig.mjs'
import {charging} from './water.mjs'
const p='../work/frames/',hold=Array.from({length:48},(_,i)=>i<12?64+i:132+i)
let clips=[],strip=[],errors=[]
for(let n=0;n<372;n++){
 const a=await sharp(p+n+'.png').raw().toBuffer()
 let e=[0,0,0,0]
 for(let i=0;i<480;i++){
  if(a[i*4+3]>60)e[0]++
  if(a[(383*480+i)*4+3]>60)e[1]++
 }
 for(let i=0;i<384;i++){
  if(a[i*1920+3]>60)e[2]++
  if(a[i*1920+1919]>60)e[3]++
 }
 if(e.some(Boolean))clips.push([n,...e])
 if(hold.includes(n))strip.push(a)
 const {P}=ribbon(0,0,n/30,motion(n/30).reach)
 const length=P.slice(1).reduce((v,[x,y],i)=>v+Math.hypot(x-P[i][0],y-P[i][1]),0)
 assert(Math.abs(length-265)<.000001)
}
console.log('Clips',clips.length,clips.slice(0,6))
for(let i=0;i<48;i++){
 let a=strip[i],b=strip[(i+1)%48],delta=0
 for(let j=3;j<a.length;j+=4)delta+=Math.abs(a[j]-b[j])
 errors.push(Math.round(delta/255))
}
console.log('Charge opacity displacement',errors,errors[47]/(errors.reduce((a,b)=>a+b)/48))
const t=64/30,c=112/30
const again=await sharp(await renderActor(t,charging(t,c),c)).raw().toBuffer()
let diffs=0
for(let i=0;i<again.length;i++)if(Math.abs(strip[0][i]-again[i])>3)diffs++
console.log('Boundary error in channels',diffs)
assert(diffs<120)
assert(!clips.length)
