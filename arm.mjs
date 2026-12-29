// Optional articulated rear arm. The matte and pivots are supplied per sheet.
// Build a layer once, then sample upper arm and forearm about their own pivots.
export function splitRear(pose, rig, w, h) {
  const {outline,shoulder,elbow,hand}=rig
  const local=([x,y])=>[pose.anchorX+x,pose.groundY+y]
  const points=outline.map(local), cells=[]
  const root=local(shoulder), mid=local(elbow), tip=local(hand)
  const inside=(x,y)=>{
    let yes=false
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [a,b]=points[i], [c,d]=points[j]
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes
    }
    return yes
  }
  const layer=Buffer.alloc(pose.raw.length)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4
    if(pose.raw[i+3]&&inside(x,y)){
      pose.raw.copy(layer,i,i,i+4)
      pose.raw.fill(0,i,i+4)
      cells.push(i)
    }
  }
  if(!cells.length)throw Error('Empty arm matte')
  const frames=rig.angles
  return (f,body,posed)=>{
    const [a,b]=frames[Math.min(frames.length-1,Math.max(0,f-60))]
    const rotate=([x,y],[cx,cy],angle,[tx,ty])=>[
      tx+(x-cx)*Math.cos(angle)-(y-cy)*Math.sin(angle),
      ty+(x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle)]
    const chest=posed[5]
    const origin=rotate(root,[pose.restJoints[5].x,pose.restJoints[5].y],chest.rot,[chest.x,chest.y])
    const joint=rotate(mid,root,a,origin), wrist=rotate(tip,mid,b,joint)
    for(const [base,to,pivot,angle,lower] of [[root,origin,mid,a,false],[mid,joint,mid,b,true]]){
      for(let y=Math.max(0,Math.floor(to[1]-30));y<Math.min(h,to[1]+30);y++){
        for(let x=Math.max(0,Math.floor(to[0]-30));x<Math.min(w,to[0]+30);x++){
          const i=4*(y*w+x)
          if(body[i+3])continue
          const [sx,sy]=rotate([x,y],to,-angle,base)
          const side=((sx-pivot[0])*(tip[0]-root[0])+(sy-pivot[1])*(tip[1]-root[1]))/Math.hypot(tip[0]-root[0],tip[1]-root[1])
          if(lower?side< -1.8:side>1.8)continue
          const ix=Math.round(sx),iy=Math.round(sy)
          if(ix<0||ix>=w||iy<0||iy>=h)continue
          const j=4*(iy*w+ix)
          if(layer[j+3])layer.copy(body,i,j,j+4)
        }
      }
    }
    return wrist
  }
}
