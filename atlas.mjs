import sharp from 'sharp'
import fs from 'node:fs'
import assert from 'node:assert/strict'
// Control points in the original square cells, from snout through neck to tail.
const bones=[
 [[372,173],[307,141],[255,131],[223,148],[224,187],[251,219],[271,254],[271,293],[250,329],[213,346],[170,341],[143,322],[136,297],[153,268],[128,246],[97,249],[64,254],[36,236]],
 [[369,69],[300,102],[243,129],[208,157],[176,196],[166,243],[187,291],[226,313],[264,300],[272,268],[244,238],[178,226],[125,216],[102,243],[120,287],[163,311],[194,334],[165,348],[107,342],[59,306],[36,270]],
 [[370,334],[321,277],[282,233],[233,218],[189,207],[156,186],[119,173],[80,162],[67,140],[79,110],[107,85],[130,80],[110,71],[81,67],[58,75],[28,98]]
]
const conf=JSON.parse(fs.readFileSync('megaray.json'));conf.poses={}
const S=192, F=400/S,pi=Math.PI
const names=['idle','charge','cast'],counts=[40,32,16],ms=[50,40,40]
const sheet=sharp('MegaRayquaza.png')
const {width,height}=await sheet.metadata()
assert.equal(width,height*3)
const rig={}
for(const [k,name] of names.entries()){
 const path=bones[k],dist=[0]
 for(let i=1;i<path.length;i++)dist.push(dist.at(-1)+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
 const joints=Array.from({length:49},(_,j)=>{
  let d=dist.at(-1)*(j/48),i=1
  while(i<path.length-1&&dist[i]<d)i++
  return path[i].map((v,n)=>path[i-1][n]+(v-path[i-1][n])*(d-dist[i-1])/(dist[i]-dist[i-1]))
 })
 rig[name]=joints
 // Each sample shares weights with neighbouring joints; distant streamers follow with lag.
 const source=await sheet.clone().extract({left:height*k,top:0,width:height,height}).ensureAlpha().raw().toBuffer()
 const map=[]
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const X=(x+.5)*F,Y=(y+.5)*F
  let total=0,weights=[],near=Infinity
  for(let j=0;j<=48;j++){
    const [a,b]=joints[j],rr=(X-a)**2+(Y-b)**2
    near=Math.min(near,rr)
    const w=1/(rr+1100)**2.4
    total+=w;weights.push(w)
  }
  map.push({X,Y,weights:weights.map(w=>w/total),lag:Math.min(1,near/9800)})
 }
 const count=counts[k],pages=[]
 for(let frame=0;frame<count;frame++){
   const phase=frame*2*pi/count,amp=[.7,1,.57][k]
   const transforms=joints.map(([a,b],i)=>{
     const u=i/48,theta=phase-6.4*u,tail=u**2
     const tilt=amp*(.018+.056*tail)*Math.sin(theta)
     const z=amp*9*Math.sin(theta+.7),scale=800/(800-z)
     const c=1-Math.cos(tilt)/scale,s=Math.sin(tilt)/scale
     return [c,s,amp*(4+12*tail)*Math.sin(theta)-c*a-s*b,
       amp*(5+10*tail)*Math.cos(theta-.45)+s*a-c*b]
   })
   const page=Buffer.alloc(S*S*4)
   for(let i=0;i<map.length;i++){
    const {X,Y,weights,lag}=map[i]
    let dx=lag*amp*6*Math.sin(phase+Y*.022),dy=lag*amp*6*Math.cos(phase+X*.022)
    for(let j=0;j<49;j++){
      const [c,s,b,d]=transforms[j]
      dx+=weights[j]*(c*X+s*Y+b);dy+=weights[j]*(-s*X+c*Y+d)
    }
    const cx=(X-dx)*height/400,cy=(Y-dy)*height/400
    let r=0,g=0,b=0,a=0
    for(let v=-1;v<=1;v++)for(let h=-1;h<=1;h++){
     let px=Math.floor(cx+h*1.23),py=Math.floor(cy+v*1.23)
     if(px<0||px>=height||py<0||py>=height)continue
     const p=4*(py*height+px),alpha=source[p+3]
     a+=alpha;r+=alpha*source[p];g+=alpha*source[p+1];b+=alpha*source[p+2]
    }
    if(a>108){page[i*4]=r/a;page[i*4+1]=g/a;page[i*4+2]=b/a;page[i*4+3]=Math.round(a/9)}
   }
   pages.push(page)
 }
 const webp=await sharp(Buffer.concat(pages),{raw:{width:S,height:S*count,pageHeight:S,channels:4}}).webp({loop:0,quality:94,alphaQuality:95,effort:3,delay:Array(count).fill(ms[k])}).toBuffer()
 fs.writeFileSync('assets/megaray/'+name+'.webp',webp)
 conf.poses[name]={src:'data:image/webp;base64,'+webp.toString('base64'),flipBase:1}
 console.log(name,count,webp.length)
}
fs.writeFileSync('characters/megaray.json',JSON.stringify(conf))
fs.writeFileSync('rig.json',JSON.stringify(rig))
