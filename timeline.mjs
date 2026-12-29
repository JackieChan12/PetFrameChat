// This factory is shared by the offline compiler and both browser bundles.
export function createTiming() {
  const release = 71, duration = 850, lead = 230;
  // All boundaries are in milliseconds from the start of the wind-back.
  const keys = [[60,0],[66,137],[68,178],[71,242],[78,407],[86,608],[96,duration]];
  function map(value, axis) {
    const j = 1 - axis;
    for(let i=1; i<keys.length; ++i){
      const a=keys[i-1], b=keys[i];
      if(value<=b[axis]) return a[j]+(b[j]-a[j])*Math.max(0,(value-a[axis])/(b[axis]-a[axis]));
    }
    return keys.at(-1)[j];
  }
  const releaseMs = map(release,0);
  function sample(ms){
    const frame=Math.min(95.999,map(ms,1));
    const progress=ms<releaseMs ? null : Math.min(0.999,(ms-releaseMs)/(duration-releaseMs));
    return {frame,progress};
  }
  function movie(n){
    if(n<28)return {frame:n*24/28,progress:null};
    if(n<52)return {frame:24+(n-28)/2,progress:null};
    if(n<112)return {frame:36+((n-52)%30)*24/30,progress:null};
    return sample((n-112)*duration/80);
  }
  const delays=Array.from({length:36},(_,i)=>Math.round(map(61+i,0))-Math.round(map(60+i,0)));
  return {release,releaseMs,duration,lead,sample,movie,delays};
}
export default createTiming()
