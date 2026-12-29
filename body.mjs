const {sin,cos,PI,hypot,atan2}=Math
const tau=2*PI
const mix=(a,b,u)=>a+(b-a)*u
const smooth=u=>(u=Math.max(0,Math.min(u,1)),u*u*(3-2*u))
const point=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
const pt=([x,y])=>x.toFixed(2)+' '+y.toFixed(2)
const path=(d,c,w=0,s='#060e32')=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const oval=([x,y],a,b,col,r=0,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${r*180/PI} ${x} ${y})" fill="${col}" stroke="#08133d" stroke-width="${w}"/>`
const off=(p,r,d,v=0)=>[p[0]+d*cos(r)-v*sin(r),p[1]+d*sin(r)+v*cos(r)]
const dir=(a,b)=>atan2(b[1]-a[1],b[0]-a[0])
function mesh(P,W,A=[]){
 const at=(i,k)=>off(P[i],A[i]??dir(P[Math.max(0,i-1)],P[Math.min(P.length-1,i+1)]),0,k*W[i])
 return (a,b,s=0,e=P.length-1)=>{
 let d='M'+pt(at(s,a))
 for(let i=s+1;i<=e;i++)d+='L'+pt(at(i,a))
 for(let i=e;i>=s;i--)d+='L'+pt(at(i,b))
 return d+'Z'
 }
}
export function ribbon(x,y,t,reach,phase=0){
 const P=[[x,y]],W=[],A=[],N=56
 // Accumulate angle along a chain of fixed-length segments. The travelling wave is angular, not an offset of a texture.
 for(let i=0;i<=N;i++){
  const f=i/N,p=tau*t/1.6+phase-6.9*f
  const a=.09+.28*reach+(.42+.31*f)*sin(p)*(1-.30*reach)+.16*sin(p*2+.9*f)+.26*cos(PI*1.45*f)-.21*f
  A.push(PI+a);W.push(16.5+9.8*smooth((f-.65)/.35)+1.65*sin(p+.3))
  if(i<N)P.push(off(P[i],PI+a,265/N))
 }
 return {P,A,W}
}
export function tail(x,y,t,reach,phase=0){
 const {P,A,W}=ribbon(x,y,t,reach,phase),N=P.length-1
 const curve=mesh(P,W,A),end=P[N],r=A[N],rad=W[N]
 const upper=P.map((p,i)=>off(p,A[i],0,W[i]))
 const lower=P.map((p,i)=>off(p,A[i],0,-W[i]))
 let d='M'+upper.map(pt).join('L')
 for(let j=1;j<16;j++)d+='L'+pt(off(end,r,rad*sin(j*PI/16),rad*cos(j*PI/16)))
 d+='L'+lower.reverse().map(pt).join('L')+'Z'
 return path(d,'#f87990',5,'#5e162e')+path(curve(-.94,-.46),'#e04664')+path(curve(.45,.88,6,N-2),'#ff9fac')+path(curve(-.7,.92,0,4),'#ce334b')+oval(off(end,r,5,9),10,5,'#ffd2d8',r)+oval(off(end,r,-12,12),4,3,'#fff0f2',r)
}
// Joined tapered shapes. A single ink silhouette is drawn behind every overlapping fill.
function tube(a,b,w,v,k){
 const r=dir(a,b),c=point(a,b,.52)
 const L=off(a,r,0,w),R=off(a,r,0,-w),D=off(b,r,0,-v),U=off(b,r,0,v)
 return 'M'+pt(L)+' Q'+pt(off(c,r,0,k))+' '+pt(U)+' A'+v+' '+v+' 0 0 0 '+pt(D)+' Q'+pt(off(c,r,0,-k))+' '+pt(R)+' A'+w+' '+w+' 0 0 0 '+pt(L)+'Z'
}
function streak(a,b,r1,r2,color){
 const r=dir(a,b)
 return path('M'+pt(off(a,r,0,-.22*r1))+'Q'+pt(off(point(a,b,.35),r,0,-.86*r1))+' '+pt(off(b,r,0,-.42*r2))+' L'+pt(off(point(a,b,.33),r,0,-.2*r1))+'Z',color)
}
const outline=d=>path(d,'#0e205e',5)
function mark(center,rx,ry,r){
 return oval(center,rx,ry,'url(#pearl)',r,2.5)+oval(off(center,0,-rx*.13,-ry*.58),rx*.31,ry*.16,'white',r)
}
export function arm(s,e,h,front,hand,spread){
 const r=dir(s,h)
 const upper=tube(s,e,17,20,10.5),fore=tube(e,h,20,12,11)
 let outlinePath=outline(upper)+outline(fore),fill=path(upper,'#1d398a')+path(fore,'url(#blue)')
 const palm=off(h,hand,9),p=tube(h,palm,12,16,19)
 outlinePath+=outline(p);fill+=path(p,'#233e90')
 let shine=''
 const sign=front?1:-1
 for(let i=-1;i<=1;i++){
  const a=hand+i*sign*mix(.28,.99,spread)
  const tip=off(palm,a,(i?41:36)*mix(.55,1,spread))
  const digit=tube(palm,tip,12,9,6)
  outlinePath+=outline(digit)+oval(tip,11,10,'#162969',a,4)
  fill+=path(digit,'#243f93')+oval(tip,10,9,'#213987',a)
  shine+=oval(off(tip,0,-1,-4),6,2.7,'#5274c4',a)
 }
 return outlinePath+fill+streak(s,e,16,16,'#335aba')+streak(e,h,14,10,'#4064bc')+shine+mark([e[0]-2,e[1]-3],16,10,r)
}
export function legs(x,y,nx,ny,k,farK,f,farF,rot,step,weight){
 const A=[x-7,y],B=[x+9,y],N=[nx,ny+15]
 const rear=tube(A,k,22,33,53),front=tube(B,farK,20,33,46)
 const calf=tube(k,f,24,12.5,10),farCalf=tube(farK,farF,24,13,9)
 const chest=tube(N,[x,y+12],39,25,9)
 const r=dir(N,A),rk=dir(A,k),fk=dir(B,farK)
 function foot(F,angle,right){
  const base=off(F,angle,24)
  let ink=outline(tube(F,base,13,17,13)),under=path(tube(F,base,13,17,13),'#203983'),light=''
  for(let i=0;i<2;i++){
   const d=angle+(right?1:-1)*(i?.14:-.49)
   const toe=off(F,right?angle-.72:0,(right?1:-1)*(i?63:12),i?43:45),web=tube(base,toe,16,11,11)
   ink+=outline(web)+oval(toe,18,11,'#102565',0,4)
   under+=path(web,'#1a337c')+oval(toe,17,10,'#223e94',0)
   light+=oval(off(toe,0,0,-4),10,3,'#4b70c6')
  }
  const q=off(base,angle,21)
  const tri=[off(F,right?angle-.72:0,(right?1:-1)*10,45),off(F,right?angle-.72:0,(right?1:-1)*65,43),F]
  const webbing='M'+tri.map(pt).join('L')+'Z'
  return [ink+outline(webbing),path(webbing,'#22377d')+under+oval(off(F,right?angle-.72:0,(right?1:-1)*34,35),17,7,'#ffe7a0',right?angle-.72:0)+light]
 }
 const L=foot(f,PI-.77,false),R=foot(farF,.72+rot*PI/180,true)
 const far=R[0]+outline(farCalf)+outline(front)+R[1]+path(farCalf,'#142a73')+path(front,'url(#blue)')+streak(B,farK,28,22,'#2a4ba1')+mark(off(farK,fk,-14,-8),25,16,fk)
 const top=outline(chest)+path(chest,'#213e92')+streak(N,A,34,25,'#3055af')+path('M'+pt(off(N,r,0,22))+'L'+pt(off(N,r,46,-4))+'L'+pt(off(N,r,0,-21))+'Z','#ffe995',2.4)
 const near=L[0]+outline(calf)+outline(rear)+L[1]+path(calf,'url(#blue)')+streak(k,f,21,13,'#2c51a9')+path(rear,'url(#blue)')+streak(A,k,37,28,'#385ab1')+mark(off(k,rk,-13,3),26,22,rk)
 // Draw the near hip and waist as one uninterrupted skin surface.
 return far+top+near+path(tube(point(N,A,.58),A,17,20,18),'url(#hip)')
}
