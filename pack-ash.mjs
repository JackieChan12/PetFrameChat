import fs from 'node:fs'
import sharp from 'sharp'
import './render.mjs'
const root='assets/ash/',p='../work/frames/',config=JSON.parse(fs.readFileSync('ash.json'))
fs.mkdirSync(root,{recursive:true})
const empty='#00000000'
async function atlas(key,first,count,cols,w,h,prefix){
 const tiles=[]
 for(let n=0;n<count;n++){
  const input=await sharp(p+prefix+(first+n)+'.png').resize(w,h,{fit:'fill'}).png().toBuffer()
  tiles.push({input,left:n%cols*w,top:Math.floor(n/cols)*h})
 }
 await sharp({create:{width:w*cols,height:h*(count/cols),channels:4,background:empty}}).composite(tiles).webp({quality:94,alphaQuality:99,effort:4}).toFile(root+key+'.webp')
}
await atlas('sequence',0,228,12,320,256,'')
await atlas('rest',228,144,12,240,192,'')
await atlas('water',88,36,6,240,216,'w')
config.poses={}
for(const [key,N] of Object.entries({idle:48,charge:48,cast:1})){
 let pages=[]
 for(let i=0;i<N;i++){
  const frame=p+(key==='idle'?228+i:key==='charge'?(i<12?64+i:132+i):95)+'.png'
  const offset=key==='cast'?50:0
  const raw=await sharp(frame).extract({left:offset,top:0,width:384,height:374}).resize(240,232,{fit:'fill'}).raw().toBuffer()
  pages.push(raw)
 }
 const delays=pages.map((_,i)=>i%3?33:34)
 const webp=await sharp(Buffer.concat(pages),{raw:{width:240,height:232*N,pageHeight:232,channels:4}}).webp({quality:95,loop:0,delay:delays}).toBuffer()
 fs.writeFileSync(root+key+'.webp',webp)
 config.poses[key]={src:'data:image/webp;base64,'+webp.toString('base64'),flipBase:1}
}
fs.writeFileSync('characters/ash.json',JSON.stringify(config))
await import('./build.mjs')
