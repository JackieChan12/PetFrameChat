import data from './sprites'

function load(src:string) {
  const img=new Image()
  img.src=src
  return img
}
let atlas:HTMLImageElement, fx:HTMLImageElement
export const timing = {lead:data.lead, release:data.release, duration:data.duration}
export const mooSrc = data.moo

export function draw(ctx:CanvasRenderingContext2D, now:number, held:number, cast:number) {
  atlas ??= load(data.atlas)
  fx ??= load(data.fx)
  if (!atlas.naturalWidth || !fx.naturalWidth) return
  const w=ctx.canvas.width, ground=139, center=84
  ctx.clearRect(0,0,w,150)
  const f=cast>=0 ? data.frames[Math.min(data.duration-1,Math.floor(cast))]
    : held<0 ? now*.024%24 : held<data.lead ? 24+12*held/data.lead : 36+(held-data.lead)*.026%24
  const i=f>=60 && f<71 ? Math.min(70,Math.round(f)) : Math.floor(f)
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(atlas,i%12*160,Math.floor(i/12)*128,160,128,center-76,ground-122,160,128)
  ctx.imageSmoothingEnabled=true
  function effect(tile:number,x:number,y:number,width:number,pivot=.5) {
    ctx.drawImage(fx,tile%8*220,Math.floor(tile/8)*176,220,176,x-width*pivot,y-width*.4,width,width*.8)
  }
  if(cast>=data.release){
    const p=(cast-data.release)/(data.duration-data.release)
    const x=center+data.hands[71][0],y=ground+data.hands[71][1],end=w-94
    if(p<.48){
      const u=p/.48
      effect(18+Math.floor(14*u),x+(end-x)*(1-Math.pow(1-u,1.35)),y-11*Math.sin(Math.PI*u),180*(.38+.62*Math.min(1,u*4)),.642)
    }else effect(32+Math.min(15,Math.floor((p-.48)*16/.52)),end,y,180)
  }else if(f>=28 && f<71){
    const a=Math.floor(f), k=f-a
    const hand=(axis:number)=>data.hands[a][axis]*(1-k)+data.hands[a+1][axis]*k
    effect(f<36?Math.floor((f-28)*.75):6+Math.floor(now*.028)%12,center+hand(0),ground+hand(1),f<36?68:64-8*Math.min(1,Math.max(0,(f-59)/3)))
  }
}