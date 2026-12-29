import {arm,legs,tail} from './body.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
const src='Ash.png',T=Math.PI*2
export const svg=(w,h,W,H,body,x=0,y=0)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${x} ${y} ${W} ${H}" preserveAspectRatio="none">${body}</svg>`)
async function cut(l,t,w,h,d,ox,oy){
 const a=sharp(src).extract({left:l,top:t,width:w,height:h})
 if(d)a.composite([{input:svg(w,h,w,h,'<path d="'+d+'" fill="white"/>'),blend:'dest-in'}])
 const b=await a.png().toBuffer()
 return (x,y,r=0,sx=1,sy=sx)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})"><image x="${-ox}" y="${-oy}" width="${w}" height="${h}" xlink:href="data:image/png;base64,${b.toString('base64')}"/></g>`
}
const head=await cut(750,175,395,216,'M115 2H390V105L373 140L369 157L379 159L377 190Q365 211 327 212L302 210L267 204L244 181L244 163L213 151Z',312,190)
const folded=await cut(300,320,233,120,'M50 38L71 32L87 35L112 51L138 60L169 56L196 45L222 110L189 111L147 102L118 112L69 108Z',130,70)
export const sat=v=>Math.min(1,Math.max(v,0)),mix=(a,b,p)=>a+(b-a)*p,sm=v=>sat(v)**2*(3-2*sat(v))
const {sin,cos,PI,atan2,hypot}=Math
function path(d,c,w=0,stroke='#050e30'){return `<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`}
function ell(x,y,a,b,c,r=0,w=0){return `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${r} ${x} ${y})" fill="${c}" stroke="#09123a" stroke-width="${w}"/>`}
const group=(x,y,r,s)=>`<g transform="translate(${x} ${y}) rotate(${r})">${s}</g>`
const defs=`<defs>`+Object.entries({hip:['#213e92','#213e92','#253f90','#203a8a'],blue:['#10245d','#3458b4','#203e92','#112660'],ice:['#3e98ba','#dcffff','#98e3ed','#4eb3cf'],pearl:['#ffffff','#e6e8f3','#b4b9d2','#898faf'],pink:['#f05776','#ff95a1','#f55272','#a52147']}).map(([id,C])=>`<linearGradient id="${id}" x1="0%" y1="0%" x2="${id==='pink'||id==='pearl'?0:100}%" y2="${id==='pink'||id==='pearl'?100:0}%">${C.map((c,i)=>'<stop offset="'+[0,.32,.69,1][i]+'" stop-color="'+c+'"/>').join('')}</linearGradient>`).join('')+'</defs>'
function fins(x,y,r,reach){
 return [-1,1].map(i=>group(x,y,r-i*37,`<g transform="scale(1 ${1-reach*(i<0?.49:.08)})">`+path('M-26 0H26L12 136Q10 197 0 226Q-10 195 -14 140Z','url(#ice)',5,'#105992')+path('M-14 91L12 107L11 125L-12 109Z','#f4feff')+path('M-20 7L-9 15L-11 120Z','#c4fbff')+'</g>')).join('')
}
export function motion(t,clock=t){
 const ramp=(a,b)=>sm((t-a)/(b-a)),wave=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const lift=wave(.46,1.12,4.02,4.56),hold=wave(1.04,1.3,2.54,2.75),prep=wave(2.534,2.72,2.73,2.94)
 const step=wave(2.59,2.94,3.76,4.16),weight=wave(2.65,2.99,3.64,4.19),reach=wave(2.7,2.98,3.51,4.09)
 const dip=wave(.42,.61,.62,.92)*10+prep*34+16*wave(2.84,2.98,3,3.24)
 const sway=(1-cos(T*clock/1.6))*3
 const x=129*weight-24*prep,y=-238+dip+90*weight+sway
 const nx=x+2+110*reach-21*prep,ny=y-100+36*reach-3*lift
 const front=[nx+34,ny+13],back=[nx-38,ny+13]
 const u=sm((lift-.12)/.88),a=sin(PI*u),f=sm((t-3.5)/.65)
 const ah=50*sm((t-3.54)/.62)
 const readyX=nx+129+3*sin(clock*T/1.6)*hold-16*prep,readyY=ny-111-5*hold-prep*18
 const hx=mix(nx-18,readyX,u)+94*a,hy=mix(ny+49,readyY,u)+51*a
 const swing=wave(2.68,2.965,3.47,4.06)
 const radius=162
 const angle=mix(-.82,0,swing)
 const wrist=[mix(hx,nx+radius+7,swing)+32*sin(PI*swing),mix(hy,ny-12,swing)-12*sin(PI*swing)+ah*sin(PI*f)]
 const elbow=[mix(mix(nx+54,nx+86,u)+62*a,nx+94,swing),mix(mix(ny+49,ny-54,u)+85*a,ny-10,swing)+ah*sin(PI*f)*.63]
 const bh=[mix(nx+23,nx-152,u)-55*a-44*reach,mix(ny+25,ny+86,u)+60*a-65*reach]
 const be=[mix(nx-57,nx-97,u)-23*a-40*reach,mix(ny+50,ny+52,u)+33*a-50*reach]
 return {t,lift,hold,prep,step,weight,reach,dip,x,y,nx,ny,front,back,u,a,wrist,elbow,bh,be,swing}
}
export async function renderActor(t,extra="",clock=t,phase=0){
 const {lift,prep,step,weight,reach,x,y,nx,ny,front,back,u,a,wrist,elbow,bh,be,swing}=motion(t,clock)
 const footLift=sin(PI*step),frontFoot=[17+239*step,-53-58*footLift],rearFoot=[-20,-53]
 const knee=[36+252*step,-166+30*weight-39*footLift+prep*28]
 const rearKnee=[-19+78*weight-18*prep,-166+40*weight+prep*27]
 const lean=atan2(nx-x,y-ny)*180/PI

 const cast=sm((t-2.68)/.33)-sm((t-3.4)/.66)
 let parts=tail(nx-48,ny-11,clock,reach,phase)+fins(nx-10,ny+6,lean*.27,reach)
 parts+=legs(x,y,nx,ny,rearKnee,knee,rearFoot,frontFoot,-21*footLift,step,weight)
 const handR=atan2(wrist[1]-elbow[1],wrist[0]-elbow[0])
 const handL=atan2(bh[1]-be[1],bh[0]-be[0])
 const handOpen=sm(u/.54)
 if(u>.048){
  parts+=arm(front,elbow,wrist,true,handR+handOpen*(-PI/2+1.55*swing-handR)*sm((u-.58)/.42),handOpen)
  parts+=arm(back,be,bh,false,handL-.06,handOpen)
 }else parts+=folded(nx,ny+28)
 parts+=head(nx,ny,2*lift-5*prep+9*cast-3*a)
 return sharp(svg(480,384,1200,960,defs+parts+extra,-375,-920)).png().toBuffer()
}
