// Local-space controls. Hip and torso lead the throw, the wrist and fabric trail it.
const tau = Math.PI*2
const {sin,cos,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
// Non-overshooting cubic interpolation through irregularly timed control points.
function curve(keys, t) {
  if(t<=keys[0][0])return keys[0].slice(1)
  const i=keys.findIndex(k=>k[0]>=t)
  if(i<0)return keys.at(-1).slice(1)
  const a=keys[i-1], b=keys[i], dt=b[0]-a[0], u=(t-a[0])/dt
  return a.slice(1).map((v,j)=>{
    const col=j+1
    const sec=k=>(keys[k+1][col]-keys[k][col])/(keys[k+1][0]-keys[k][0])
    const tangent=k=>{
      if(k===0||k===keys.length-1)return 0
      const p=sec(k-1),q=sec(k)
      return p*q>0?2*p*q/(p+q):0
    }
    return mix(v,b[col],ease(u))+dt*u*(1-u)*((1-u)*tangent(i-1)-u*tangent(i))
  })
}
// frame, pelvis x/y, torso, head counter-rotation, upper arm, elbow, reach, step, toe height
const action=[
  [60,-2,1.5,.04,-.03,0,0,1,1,0],
  [63,-4,3,.00,.01,-.04,-.04,.98,-1,-3],
  [66,-7,4,-.12,.10,-.10,-.06,.94,-4,-6],
  [67,-6,3,-.09,.08,-.13,-.06,.95,-3,-6],
  [68,-2,1,-.03,.01,-.59,-.15,.90,0,-4],
  [69,5,1,.06,-.05,-.48,-.09,.96,6,-2],
  [70,10,3,.12,-.10,-.29,-.04,1.01,11,0],
  [71,13,4,.16,-.13,-.13,.01,1.06,13,0],
  [73,14,5,.19,-.15,-.02,.06,1.08,13,0],
  [78,12,6,.20,-.16,.11,.11,1.02,13,0],
  [82,9,7,.22,-.16,.25,.18,.97,13,0],
  [85,6,7,.15,-.12,.33,.21,.91,10,-1],
  [86,5,6,.11,-.09,.16,.12,.95,8,-2],
  [89,2,4,.05,-.04,.06,.04,.98,4,-4],
  [92,-.4,1,.01,-.01,-.04,0,1,1,-1],
  [94,0,-.45,0,0,-.03,0,1,0,0],
  [96,0,0,0,0,0,0,1,0,0]
]
export function controls(f,K,totalCells){
  let pose,ctrl
  const rest=K[0].restJoints
  if(f<24){
    const p=tau*f/24
    pose=f>=7&&f<18?K[1]:K[0]
    const b=sin(p)
    ctrl={hipDx:.66*b,hipDy:1.6*b,torsoRot:.026*b,headRot:-.021*b,
      armRot:-.04*b,elbowBend:.035*sin(p-.5),scarfPhase:p,scarfAmp:4.6,scarfPitch:.036*b}
  }else if(f<36){
    const t=(f-24)/12, u=ease(t)
    pose=f<28?K[2]:f<32?K.seal:K[3]
    ctrl={hipDx:-2*u,hipDy:1.5*u+1.55*sin(PI*t),torsoRot:.04*u+.024*sin(PI*t),
      headRot:-.035*u,armRot:-.11*sin(PI*t),frontStepX:u,frontLiftY:-2.8*sin(PI*t),
      scarfPhase:tau*t,scarfAmp:4.6+1.8*u,scarfPitch:.075*u}
  }else if(f<60){
    pose=K[3]
    const p=tau*(f-36)/24
    ctrl={hipDx:-2+.72*sin(p),hipDy:1.5+1.42*sin(p),torsoRot:.04+.022*sin(p),
      headRot:-.035-.019*sin(p),armRot:-.055*sin(p),elbowBend:.048*sin(p-.5),
      armScale:1+.024*sin(p),frontStepX:1,scarfPhase:p,scarfAmp:6.4,scarfPitch:.075+.06*sin(p-.5)}
  }else{
    pose=f<61&&totalCells===6?K[3]:f<68?K[4]:f<78?K[5]:f<86?K[6]:f<91?K[7]:f<94?K[2]:K[0]
    const [hipDx,hipDy,torsoRot,headRot,armRot,elbowBend,armScale,frontStepX,frontLiftY]=curve(action,f)
    const [scarfPhase,scarfAmp,scarfPitch]=curve([
      [60,0,6.4,.075],[67,2.5,7.5,.18],[71,3.65,7.5,-.04],
      [76,5.6,8,-.14],[83,8.5,7,.12],[90,10.5,5.5,.07],[96,2*tau,4.6,0]
    ],f)
    ctrl={hipDx,hipDy,torsoRot,headRot,armRot,elbowBend,armScale,frontStepX,frontLiftY,scarfPhase,scarfAmp,scarfPitch}
    if(f<68&&K[4]===K[3]){
      const u=ease((f-60)/7)
      ctrl.armRot-=.48*u
      ctrl.elbowBend-=.15*u
    }
    if(totalCells===8&&f>=78&&f<86)ctrl.armRot*=.32
  }
  // Align foot contacts across poses of different widths. Preserve the drawn stance.
  const stance=f<36?ease((f-24)/12):f<60?1:f<68?1+.24*ease((f-60)/7):1.24*(1-ease((f-82)/13))
  const r=pose.restJoints
  const delta=Math.max(-11,Math.min(11,K[3].restJoints[0].x-rest[0].x))
  ctrl.rearSlideX=Math.max(-9,Math.min(9,rest[0].x+delta*stance-r[0].x))
  const step=ctrl.frontStepX||0
  ctrl.frontStepX=step+Math.max(-6,Math.min(6,mix(rest[2].x,K[3].restJoints[2].x,Math.min(1,stance))-r[2].x))
  return {pose,ctrl}
}

// Sample the projected grip for each cel, then bridge gaps between drawn poses.
// Use a lifted arc during the fast change from a rear grip to the forward palm.
export function handTrack(samples,articulated) {
  const track=samples.map(p=>p.slice())
  function join(i,j,lift) {
    const a=track[i],b=track[j]
    for(let k=i+1;k<j;k++){
      const t=(k-i)/(j-i),u=ease(t)
      track[k]=[mix(a[0],b[0],u),mix(a[1],b[1],u)-lift*sin(PI*t)]
    }
  }
  join(30,34,1.5)
  if(!articulated) join(59,63,5)
  const span=Math.abs(track[71][0]-track[65][0])
  if(articulated){
    track[60]=[mix(track[59][0],track[61][0],.35),mix(track[59][1],track[61][1],.35)]
    track[66][1]-=3
    track[67][1]-=6
  }else join(65,71,Math.min(39,span*.43))
  return track.map(p=>p.map(x=>Math.round(x*10)/10))
}
