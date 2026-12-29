import fs from 'node:fs'
import {renderActor,sm} from './rig.mjs'
import {charging,shot} from './water.mjs'
const path='../work/frames/'
fs.mkdirSync(path,{recursive:true})
export function sample(n){
 if(n<144)return [n,n]
 if(n<180)return [64,n-68]
 if(n<228){
  const k=n-180,j=k%16,h=[12,24,-12][Math.floor(k/16)]
  return [76+j,76+j+h*(1-sm(j/16))]
 }
 if(n<276)return [0,n-228]
 const k=n-276,j=k%32,h=[12,24,-12][Math.floor(k/32)]
 return [12+j,12+j+h*(1-sm(j/32))]
}
for(let i=0;i<372;i+=4){
 await Promise.all([0,1,2,3].map(async j=>{
  const n=i+j,[p,q]=sample(n),t=p/30,c=q/30
  fs.writeFileSync(path+n+'.png',await renderActor(t,charging(t,c),c))
  if(n>=88&&n<124)fs.writeFileSync(path+'w'+n+'.png',await shot(n))
 }))
 if(i%48===0)console.log(i)
}
