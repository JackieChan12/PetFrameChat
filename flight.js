// Flight uses the six drawings from the approved sheet.
// The runtime only positions the intact sprite and emits impact particles.
let serpent=null
function flyMega(now,W,buddy,fx){
 const clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>clamp(v)**2*(3-2*clamp(v))
 const home={x:94,y:125}
 const mode=fx?'cast':rage>.05?'charge':'idle'
 if(!serpent&&mode==='idle')return 'idle'
 const s=serpent??={p:home}
 if(s.mode!==mode||fx&&fx!==s.fx){
   s.prev=s.mode;s.mode=mode;s.start=fx?fx.at:now;s.from=s.p;s.fx=fx
 }
 const dt=now-s.start
 let {x,y}=s.from,pose=mode
 const mix=(a,b,t)=>a+(b-a)*t
 const end=Math.max(102,W-97)
 if(mode==='charge'){
   pose='fly'; const a=dt*.0014
   const amp=Math.max(0,end-184)*.88
   x=mix(x,Math.min(148,end)+amp*(1-Math.cos(a))*.5,ease(dt/640))
   y=mix(y,91-24*Math.sin(a*1.7),ease(dt/460))
 }else if(mode==='cast'){
   const t=clamp(dt/800),lift=ease(t/.33),d=clamp((t-.36)/.43)
   const launch=Math.min(W*.38,Math.max(103,x*.65))
   const speed=d*d*(1.85-.85*d)
   x=mix(mix(x,launch,lift),end,speed)-7*ease((t-.8)/.2)
   y=mix(mix(y,58,lift),126,speed)-10*ease((t-.8)/.2)
   if(t<.36)pose='charge'
   if(!fx.hit&&t>=.79){
     fx.hit=true
     spawnBurst(end+38,163,['#ffc966','#6ed79e','#fff3bd'],21,1.05,'orb')
     rings.push({x:end+38,y:163,r:4,maxR:37,life:1,color:'#ffbe54',lw:2})
   }
 }else{
   const u=clamp(dt/690)
   x=mix(x,home.x,ease(u));y=mix(y,home.y,ease(u))-42*Math.sin(Math.PI*u)
   if(u>=1){serpent=null;buddy.style.translate='';return 'idle'}
 }
 s.p={x,y}
 buddy.style.translate=(x-home.x).toFixed(2)+'px '+(y-home.y).toFixed(2)+'px'
 return pose
}

