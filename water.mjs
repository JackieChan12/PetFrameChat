import sharp from 'sharp'
import {svg,motion,sm,sat,mix} from './rig.mjs'
const {sin,cos,PI,atan2,exp,hypot,abs,min,max}=Math,T=2*PI
const G=`<defs>
<linearGradient id="stream" x1="0" y1="0" x2=".13" y2="1"><stop stop-color="#dcffff"/><stop offset=".18" stop-color="#61e1ff"/><stop offset=".45" stop-color="#127aca"/><stop offset=".8" stop-color="#26bcea"/><stop offset="1" stop-color="#c9ffff"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#43eaff" stop-opacity=".51"/><stop offset=".62" stop-color="#38dcff" stop-opacity=".22"/><stop offset="1" stop-color="#007bff" stop-opacity="0"/></radialGradient>
<radialGradient id="drop" cx=".4" cy=".7" r=".77"><stop stop-color="#bdffff"/><stop offset=".45" stop-color="#47cfff"/><stop offset=".77" stop-color="#2389cc"/><stop offset="1" stop-color="#efffff"/></radialGradient>
<radialGradient id="hub"><stop stop-color="#f1ffff"/><stop offset=".34" stop-color="#bffaff"/><stop offset=".76" stop-color="#83e0f1"/><stop offset=".94" stop-color="#66c5e4"/><stop offset="1" stop-color="#dcffff"/></radialGradient>
</defs>`
const f=v=>Number(v.toFixed(2))
const path=(d,c,w=0,alpha=1)=>`<path d="${d}" opacity="${f(alpha)}" fill="${w?'none':c}" stroke="${w?c:'none'}" stroke-width="${w}" stroke-linecap="round"/>`
const wrap=(s,a)=>'<g opacity="'+f(sat(a))+'">'+s+'</g>'
const at=(x,y,r,s,sy,v)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r*180/PI)}) scale(${s} ${sy})">${v}</g>`
const ellipse=(x,y,r,h,color)=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(h)}" fill="${color}"/>`
const halo=(x,y,r,h)=>ellipse(x,y,r,h,'url(#glow)')
function droplet(x,y,r,a=0,s=1){
 if(r<.65)return ''
 if(r<2.7)return ellipse(x,y,r,r*.95,'#d7fbff')
 return at(x,y,a,r,r,`<path fill="url(#drop)" d="M-${s*1.4} 0 Q0 -1.82 .8 -.62 A1 1 0 0 1 .8 .62 Q0 1.75 -${s*1.4} 0"/><ellipse cx=".18" cy="-.48" rx=".44" ry=".19" fill="#fff"/>`)
}
const pt=v=>v.map(f).join(' ')
function jet(fn,width,count,phase,opacity=1){
 let P=[],U=[],D=[],H=[],C=[]
 for(let j=0;j<=count;j++)P.push(fn(j/count))
 for(let j=0;j<=count;j++){
  let u=j/count,p=P[j],p1=P[max(0,j-1)],p2=P[min(j+1,count)]
  const a=atan2(p2[1]-p1[1],p2[0]-p1[0])
  const w=width*(.05+sin(u*PI)**.62)*(.88+.17*sin(u*18+phase)+.09*sin(u*37-phase))
  const o=k=>pt([p[0]+sin(a)*w*k,p[1]-cos(a)*w*k])
  U.push(o(1));D.push(o(-1));H.push(o(.45+.25*sin(phase+u*26)));C.push(o(-.7))
 }
 const build=P=>'M'+P.join('L')
 return wrap(path(build(U)+'L'+D.reverse().join('L')+'Z','url(#stream)')+path(build(U),'#bafaff',1.65)+path(build(C),'#52dfff',1.4)+path(build(H.slice(2,-3)),'#f3ffff',width*.23,.91),opacity)
}
// Advect caustics across each blade in blade space. Use a pale, broad hub and long, tapered translucent tips.
function blade(phase){
 const t=phase
 let v=path('M-34 -33 Q-24 -88 -13 -146 Q-6 -201 0 -208 Q9 -206 19 -129 Q30 -75 32 -30Z','#7adced')+
 path('M-34 -32Q-23 -104 -7 -177L1 -195Q-1 -112 10 -39Z','#c8ffff')+
 path('M1 -41 Q16 -109 0 -200 Q21 -132 30 -34Z','#65cbe0')+
 path('M-34 -33 Q-24 -88 -13 -146 Q-6 -201 0 -208 Q9 -206 19 -129 Q30 -75 32 -30','#e4ffff',3.4)
 for(let j=0;j<6;j++){
  const u=(j/6+t/T+2)%1,y=-43-145*u,w=(200+y)*.16
  const h=4+10*sin(j*6.2+t)**2
  v+=path('M'+(-w)+' '+y+'q'+w+' '+(-h)+' '+(w*1.8)+' '+(-h*.76)+'l-3 -5Q0 '+(y-h-8)+' '+(-w)+' '+y,'#ffffff',0,.22+.34*sin(PI*u))
 }
 v+=path('M-23 -77 Q-13 -148 -3 -187 L-10 -116Z','#f5ffff')+path('M13 -100 Q21 -69 23 -52 L14 -69Z','#259ccd')
 return v
}
function star(t,x,y,size){
 if(size<.001)return ''
 const u=t-64/30,phase=T*2.5*u
 const a=PI/4+T*(1.25*u+(u<0?.455*u*u:0))
 let v=halo(0,0,254,223)
 let fan=''
 for(let j=0;j<4;j++){
  fan+=at(0,0,j*PI/2,1,1,blade(phase+(j%2)*PI))
 }
 fan+=ellipse(0,0,57,57,'url(#hub)')+path('M-55 -9Q-52 -47 -12 -54M32 40Q55 25 55 4','#f4ffff',4)
 for(let j=0;j<3;j++){
  const ang=phase+j*T/3
  fan+=at(0,0,ang,1,1,path('M-7 -2 Q-42 -3 -32 -34 Q-35 -11 -7 -2','#ffffff',0,.88))
 }
 for(let j=0;j<4;j++){
  const ang=j*PI/2
  const arc=p=>{let r=187+8*sin(phase+7*p+j*PI)+4*cos(13*p-phase)+5*p,b=ang-.06-p*1.07;return [r*sin(b),-r*cos(b)]}
  fan+=jet(arc,6.8,23,phase+j*PI,.87)+jet(p=>{const [x,y]=arc(p*.78);return [x*(.96+.12*p),y*(.96+.12*p)]},2.3,22,phase,.81)
  for(let k=0;k<19;k++){
   const p=(k*.618+u*2.5+8)%1,b=ang-p*1.34,r=179+46*p+13*cos(k*3.31+phase)
   fan+=wrap(droplet(r*sin(b),-r*cos(b),(2+k%5)*sin(p*PI),b+PI,1.45),.99)
  }
 }
 v+=at(0,0,0,1,.82,at(0,0,a,1,1,fan))
 return at(x,y,0,size,size,v)
}
export function charging(t,clock=t){
 if(t<.9||t>=88/30)return ''
 const {wrist:[x,y],swing}=motion(t,clock)
 const z=sm((t-.90)/1.19),angle=swing*PI*.5
 const cx=x+(57+169*z)*sin(angle),cy=y-(45+160*z)*cos(angle)-17
 let v=wrap(halo(x,y-39,70*z,61*z),.78*(1-swing))
 if(t<2.12){
  const alpha=sm((t-.9)/.18)*sm((2.12-t)/.34)
  for(let j=0;j<3;j++){
   const spiral=s=>{
    const r=(1-s)*99+20+22*cos(s*8+t*8),q=T*(j/3+t*1.34-s*1.12)
    return [cx+r*cos(q)+9*sin(t*7+s*18+j),cy+(1-s)*(y-cy-46)+r*sin(q)*.25-24*s+11*cos(t*5+s*17-j)]
   }
   v+=jet(spiral,7+j,45,t*7,.88)
   for(let i=0;i<18;i++){
    const p=(i*.61+t*1.33)%1,[dx,dy]=spiral(p)
    v+=droplet(dx+sin(i*41)*27,dy+cos(i*13)*23,5*sin(p*PI),-1.1,1.8)
   }
  }
  v=wrap(v,alpha)
 }
 return G+v+star(t===64/30?clock:t,cx,cy,z)
}
export function shot(n){
 const t=n/30,a=sat((n-88)/16),b=sat((n-104)/20)
 let v=''
 if(n<109){
  const k=sm(a*4.5)*(1-sm(b*4.9)),l=345*k
  for(let i=0;i<8;i++){
   const p=i*1.86+n*.42
   const flow=s=>[-40-s*l*(.88+.1*cos(i*24)),(i-3.6)*19+(10+14*s)*sin(s*7+p)+7*cos(13*s-p)+6*sin(23*s+p)+60*s*(a-.77)]
   v+=jet(flow,4+5*(i%3),42,p,k*.79)
   for(let j=0;j<28;j++){
    const f=(i*.44+j*.618+t*2.7)%1,[x,y]=flow(f)
    v+=droplet(x+12*sin(j),y+f*49*sin(i*6+j*23),k*(2+j%5)*sin(f*PI),PI+.18*cos(p),2.2)
   }
  }
  v+=star(t,0,0,1-sm(b/.25))
 }
 if(n>=104){
  const h=1-(1-b)**2.5
  v+=wrap(halo(0,0,272,253),1-b)
  for(let j=0;j<31;j++){
   let ang=j*2.4,vx=cos(ang)*(203+71*sin(331.33*j)),vy=sin(ang)*(205+59*cos(65.19*j))-23
   const arc=p=>{let k=h*(.1+.9*p)
    return [k*vx+16*sin(j+k*6)*k,k*vy+116*(p*b)**2+36*k*sin(j+4*k)]}
   if(b>.01&&b<.64)v+=jet(arc,5+16*(1-b)**2,22,ang,sm((.64-b)/.42))
   for(let i=0;i<9;i++){
    const u=(i*.618+j*.72)%1,[x,y]=arc(.54+.49*u),d=i*2.4+j
    v+=droplet(x+h*36*cos(d),y+h*29*sin(d),(.8+8*u)*(1-b**2),atan2(vy+212*b,vx),1.8-b)
   }
  }
  v+=wrap(ellipse(0,0,114*(1-b),89*(1-b),'#dfffff'),sm((.31-b)/.31))
 }
 return sharp(svg(320,288,800,720,G+v,-460,-320)).png().toBuffer()
}
