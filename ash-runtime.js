const ashArt=new Image(),ashWater=new Image(),ashRest=new Image()
ashArt.src=packs.ash.animation
ashWater.src=packs.ash.splash
ashRest.src=packs.ash.rest
let ninja=null
function drawNinja(context,n,origin,ground,scale,end,tile=n){
 if(!ashArt.naturalWidth||!ashWater.naturalWidth||!ashRest.naturalWidth)return false
 const rest=tile>=228,i=rest?tile-228:tile,w=rest?240:320,h=rest?192:256
 context.save()
 context.imageSmoothingEnabled=true
 context.drawImage(rest?ashRest:ashArt,i%12*w,Math.floor(i/12)*h,w,h,origin-150*scale,ground-368*scale,480*scale,384*scale)
 if(n>=88&&n<124){
  const j=n-88,f=Math.min(1,j/16),start=origin+240*scale
  const x=start+(end-start)*f,y=ground+(-106+11*f-14*Math.sin(f*Math.PI))*scale
  context.drawImage(ashWater,j%6*240,Math.floor(j/6)*216,240,216,x-184*scale,y-128*scale,320*scale,288*scale)
 }
 context.restore()
 return true
}
function playNinja(now,W,buddy){
 if(!buddy||!ashArt.naturalWidth||!ashRest.naturalWidth||!ashWater.naturalWidth)return 'idle'
 const s=ninja??={frame:0,mode:'idle',last:now,exit:0,entry:0}
 const delta=Math.min(70,Math.max(0,now-s.last))*.03
 s.last=now
 if(s.mode==='idle'&&(customCast||rage>.05)){
  s.mode='raise';s.entry=Math.floor(s.frame/12);s.frame%=12
 }
 if(customCast&&s.mode!=='throw'){
  if(s.mode==='hold'){
   s.exit=Math.floor((s.frame-64)/12)
   s.frame=64+(s.frame-64)%12
  }
  s.mode='throw'
 }
 if(s.mode==='throw'){
  s.frame+=delta
  if(s.frame>=144){
   s.frame-=144;s.mode='idle';s.exit=s.entry=0;customCast=null
  }
 }else if(s.mode==='idle'){
  s.frame=(s.frame+delta)%48
 }else if(rage>.05){
  s.frame+=delta
  if(s.frame>=64){s.mode='hold';s.frame=64+(s.frame-64)%48}
 }else{
  s.frame-=delta*1.55
  if(s.frame<64)s.mode='raise'
  if(s.frame<=12){
   s.mode='idle';s.frame=12+s.entry*12;s.frame%=48;s.exit=s.entry=0
  }
 }
 const n=Math.floor(s.frame),k=Math.min(.449,W/855,(buddy.offsetHeight||166)/374)
 let tile=n
 if(s.mode==='idle')tile=228+n
 else if(n<12)tile=228+12*s.entry+n
 else if(n<44&&s.entry)tile=276+(s.entry-1)*32+n-12
 else if(s.mode==='hold'&&n>=76)tile=n+68
 else if(s.mode==='throw'&&s.exit&&n>=76&&n<92)tile=180+(s.exit-1)*16+n-76
 buddy.classList?.add('ash-action')
 drawNinja(ctx,s.mode==='hold'?64:s.mode==='idle'?0:n,44+150*k,174,k,W-37-130*k,tile)
 return s.mode==='idle'?'idle':s.mode==='throw'&&n>=88?'cast':n<16?'idle':'charge'
}
