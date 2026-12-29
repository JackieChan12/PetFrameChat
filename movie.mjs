import sharp from 'sharp'
import fs from 'node:fs'
import {svg} from './rig.mjs'
const p='../work/frames/',W=912,H=432
let seed=961
function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
let sky=`<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#070e27"/><stop offset=".54" stop-color="#162f5c"/><stop offset="1" stop-color="#438eac"/></linearGradient>
<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#20547b"/><stop offset=".35" stop-color="#123764"/><stop offset="1" stop-color="#07152c"/></linearGradient>
<radialGradient id="aura"><stop stop-color="#c7f9ff" stop-opacity=".34"/><stop offset="1" stop-color="#539de0" stop-opacity="0"/></radialGradient></defs>
<rect width="912" height="325" fill="url(#sky)"/><circle cx="683" cy="105" r="178" fill="url(#aura)"/>`
for(let i=0;i<126;i++){
 let x=Math.floor(rand()*456)*2,y=Math.floor(rand()*120)*2
 sky+='<rect x="'+x+'" y="'+y+'" width="2" height="2" fill="#b2f5ff" opacity="'+(rand()*.66+.1)+'"/>'
}
sky+='<circle cx="683" cy="105" r="46" fill="#c0e6f5"/>'
for(let i=0;i<32;i++){
 let x=rand()*930-60,y=rand()*145+50
 sky+='<path d="M'+x+' '+y+'h'+(30+100*rand())+'l-36 -4h-26l-8 2Z" fill="#95b9df" opacity=".16"/>'
}
for(let j=0;j<3;j++){
 let points=['0,330']
 for(let i=0;i<463;i++){let x=i*2,y=214+j*38+29*Math.sin(i*.023+j*1.9)+18*Math.cos(i*.048+j)+5*Math.sin(i*.136)+4*rand()
 points.push(x+','+2*Math.round(y/2))}
 sky+='<polygon points="'+points.join(' ')+' 925,334" fill="'+['#264977','#18345d','#102847'][j]+'"/>'
}
sky+='<rect y="320" width="912" height="112" fill="url(#sea)"/>'
for(let i=0;i<480;i++){
 let x=rand()*946-27,y=rand()*110+320
 sky+='<rect x="'+x+'" y="'+y+'" width="'+(rand()*48+2)+'" height="1.6" opacity="'+(rand()*.19+.03)+'" fill="#59c0ff"/>'
}
for(let i=0;i<85;i++){
 let y=rand()*110,x=680+(rand()-.5)*(y+43)
 sky+='<rect x="'+x+'" y="'+(y+320)+'" width="'+(rand()*39+4)+'" height="2" opacity="'+(rand()*.38+.08)+'" fill="#c4ecff"/>'
}
const bg=await sharp(svg(W,H,W,H,sky)).png().toBuffer()
fs.writeFileSync('assets/ash/lake.png',bg)
const raw=[],web=[]
for(let n=0;n<192;n++){
 const i=n<76?n:n<112?n+68:n-48
 let layers=[{input:p+i+'.png',left:39,top:6}]
 const f=Math.min(1,Math.max(0,(i-88)/16))
 if(i>=88&&i<124)layers.push({input:p+'w'+i+'.png',left:Math.round(245+345*f),top:Math.round(140+11*f-14*Math.sin(f*Math.PI))})
 const actor=await sharp({create:{width:W,height:H,channels:4,background:'#00000000'}}).composite(layers).png().toBuffer()
 const reflection=await sharp(actor).extract({left:0,top:251,width:W,height:126}).flip().resize(W,56,{fit:'fill'}).linear([.37,.6,.85,.37],[0,0,0,0]).png().toBuffer()
 let rings='<ellipse cx="196" cy="373" rx="102" ry="9" fill="#03112e" opacity=".64"/>'
 for(let j=0;j<4;j++){
  let z=(i/72+j*.25)%1
  rings+='<ellipse cx="197" cy="374" rx="'+(50+128*z)+'" ry="'+(4+12*z)+'" stroke="#62cbff" fill="none" stroke-width="1.6" opacity="'+.53*(1-z)+'"/>'
 }
 const frame=await sharp(bg).composite([{input:reflection,left:0,top:376},{input:svg(W,H,W,H,rings),left:0,top:0},{input:actor,left:0,top:0}]).png().toBuffer()
 if([0,34,64,71,87,98,110].includes(i))fs.writeFileSync('../work/demo'+i+'.png',frame)
 raw.push(await sharp(frame).resize(760,360).ensureAlpha().raw().toBuffer())
 web.push(await sharp(actor).resize(608,288).ensureAlpha().raw().toBuffer())
}
const stack=(pages,w,h)=>sharp(Buffer.concat(pages),{raw:{width:w,height:h*pages.length,channels:4,pageHeight:h},limitInputPixels:false})
await stack(web,608,288).webp({quality:92,effort:3,loop:0,delay:web.map((_,i)=>i%3?33:34)}).toFile('../outputs/Ash-Action-v2.webp')
await stack(raw,760,360).gif({loop:0,effort:4,dither:.12,delay:raw.map((_,i)=>i%3===1?40:30)}).toFile('../outputs/Ash-Greninja-v2.gif')
