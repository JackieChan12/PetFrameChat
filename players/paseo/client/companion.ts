import { draw, timing, mooSrc } from './paint'

const rootSelector='[data-testid="message-input-root"]'
const editorSelector='textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"]'
const sendSelector='button,[role="button"]'
const sizeSteps=[.58,.76,.44]
type Options = {moo:boolean, right:boolean, size:number}

export function mountPets(doc:Document) {
  const win=doc.defaultView!
  // A local installation can be loaded by two Paseo hosts in the same renderer.
  const slot=Symbol.for('petframechat-paseo-v1')
  const shared=doc as any
  if(shared[slot]) return shared[slot].join()
  let owners=0
  const pets=new Map<HTMLElement,ReturnType<typeof create>>()
  const options:Options={moo:false,right:false,size:0}
  const abort=new AbortController()
  const opt={signal:abort.signal}
  let frame=0,dirty=true,closed=false
  function refresh(){ dirty=true; wake() }
  function wake(){ if(!closed&&!frame&&!doc.hidden) frame=win.requestAnimationFrame(tick) }
  function tick(now:number){
    frame=0
    if(closed || doc.hidden) return
    if(dirty){
      dirty=false
      for(const [el,pet] of pets) if(!el.isConnected || !el.matches(rootSelector)){pet.remove();pets.delete(el)}
      for(const el of doc.querySelectorAll<HTMLElement>(rootSelector)) if(!pets.has(el)) pets.set(el,create(el))
      for(const pet of pets.values())pet.layout()
    }
    let active=false
    for(const pet of pets.values())if(pet.render(now))active=true
    if(active)wake()
  }
  function create(root:HTMLElement){
    const life=new AbortController()
    const cfg={signal:life.signal}
    const box=doc.createElement('div')
    box.dataset.petframechat='paseo'
    box.style.cssText='position:fixed;pointer-events:none;display:none;z-index:9;contain:layout style;'
    const canvas=doc.createElement('canvas')
    canvas.height=150
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;'
    const ctx=canvas.getContext('2d')!
    const moo=doc.createElement('img')
    moo.draggable=false
    moo.alt=''
    moo.style.cssText='position:absolute;bottom:0;pointer-events:none;image-rendering:pixelated;'
    const hit=doc.createElement('button')
    hit.type='button'
    hit.style.cssText='position:absolute;bottom:0;pointer-events:auto;cursor:pointer;padding:0;background:transparent;border:none;border-radius:35%;touch-action:manipulation;'
    hit.title='PetFrameChat · Bấm để tung chiêu · Chuột phải đổi nhân vật · Shift + bấm đổi bên · Alt + bấm đổi cỡ'
    hit.setAttribute('aria-label',hit.title)
    box.append(canvas,moo,hit)
    doc.body.append(box)
    let visible=false,pressed=-1,charge=-1,castAt=-1,last=-Infinity,pose=-1,oldX=0,oldY=0
    function reset(){pressed=charge=castAt=-1;last=-Infinity}
    function start(){
      if(castAt>=0)return
      const t=win.performance.now()
      if(charge<0)charge=t
      last=-Infinity;wake()
    }
    function cast(){
      if(castAt>=0)return
      const t=win.performance.now()
      if(charge<0)charge=t
      castAt=Math.max(t,charge+timing.lead)
      pressed=-1;last=-Infinity;wake()
    }
    function change(which:'right'|'size'|'moo'){
      if(which==='size')options.size=(options.size+1)%sizeSteps.length
      else options[which]=!options[which]
      for(const pet of pets.values())pet.reset()
      refresh()
    }
    hit.addEventListener('pointerdown',e=>{
      if(e.button!==0||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey)return
      hit.setPointerCapture(e.pointerId)
      pressed=e.pointerId;start()
    },cfg)
    hit.addEventListener('pointerup',e=>{if(pressed===e.pointerId)cast()},cfg)
    hit.addEventListener('lostpointercapture',e=>{if(pressed===e.pointerId)reset()},cfg)
    hit.addEventListener('mousedown',e=>e.preventDefault(),cfg)
    hit.addEventListener('click',e=>{
      if(e.shiftKey)change('right')
      else if(e.altKey)change('size')
      else if(!e.detail)cast()
    },cfg)
    hit.addEventListener('contextmenu',e=>{e.preventDefault();change('moo')},cfg)
    const input=(e:Event)=>e.target instanceof Element && e.target.closest(editorSelector)
    let typingUntil=0
    root.addEventListener('input',e=>{
      if(!input(e))return
      typingUntil=win.performance.now()+1050
      start()
    },cfg)
    // Observe the gesture only. Never read draft values or suppress Paseo shortcuts.
    root.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey&&!e.altKey&&input(e))cast()
    },{...cfg,capture:true})
    root.addEventListener('click',e=>{
      if(!(e.target instanceof Element))return
      const btn=e.target.closest(sendSelector)
      if(!btn || btn.matches(':disabled,[aria-disabled="true"]'))return
      const name=btn.getAttribute('aria-label')||btn.getAttribute('title')||''
      if(/^(send|submit|queue message|gửi)(\b|\s|$)/i.test(name))cast()
    },{...cfg,capture:true})
    const resize=new ResizeObserver(refresh)
    resize.observe(root)
    const intersection=new IntersectionObserver(refresh)
    intersection.observe(root)
    function layout(){
      const rect=root.getBoundingClientRect()
      const s=Math.min(sizeSteps[options.size],(rect.width-12)/285)
      const height=150*s, width=Math.min(625*s,rect.width-12)
      const x=options.right?rect.right-6-width:rect.left+6
      const y=rect.top-height+6
      oldX=rect.x;oldY=rect.y
      const style=win.getComputedStyle(root)
      visible=rect.width>=130 && rect.height>=20 && y>=0 && rect.top<win.innerHeight && x>=0 && x+width<=win.innerWidth+1 && style.visibility!=='hidden' && style.opacity!=='0'
      if(visible){
        const at=doc.elementFromPoint(rect.left+rect.width/2,rect.top+Math.min(14,rect.height/2))
        if(at&&!root.contains(at))visible=false
      }
      box.style.display=visible?'block':'none'
      if(!visible){reset();return}
      Object.assign(box.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px',transform:options.right?'scaleX(-1)':'none'})
      const cols=Math.round(width/s)
      if(canvas.width!==cols)canvas.width=cols
      Object.assign(hit.style,{left:26*s+'px',width:116*s+'px',height:110*s+'px'})
      Object.assign(moo.style,{left:20*s+'px',width:128*s+'px',height:96*s+'px',bottom:10*s+'px'})
      moo.style.display=options.moo?'block':'none'
      canvas.style.display=options.moo?'none':'block'
      last=-Infinity
    }
    function render(t:number){
      if(!visible)return false
      if(t-last<(castAt>=0?14:32))return true
      const pos=root.getBoundingClientRect()
      if(Math.abs(pos.x-oldX)>.5||Math.abs(pos.y-oldY)>.5)layout()
      if(!visible)return false
      last=t
      if(castAt>=0 && t>=castAt+timing.duration)reset()
      if(castAt<0 && pressed<0 && t>typingUntil)charge=-1
      const held=charge>=0?Math.max(0,t-charge):-1
      const elapsed=castAt>=0&&t>=castAt?t-castAt:-1
      const next=elapsed>=0?2:held>=0?1:0
      if(next!==pose){
        pose=next
        box.dataset.pose=['idle','charge','cast'][pose]
        if(options.moo)moo.src=mooSrc[next]
      }
      if(options.moo){
        if(!moo.hasAttribute('src'))moo.src=mooSrc[next]
      }else{
        moo.removeAttribute('src')
        draw(ctx,t,held,elapsed)
      }
      return true
    }
    return {reset,layout,render,remove(){life.abort();resize.disconnect();intersection.disconnect();box.remove()}}
  }
  const watch=new MutationObserver(changes=>{
    if(changes.some(c=>c.type==='attributes'||[...c.addedNodes,...c.removedNodes].some(n=>n instanceof Element && (n.matches(rootSelector+',dialog,[role="dialog"]')||n.querySelector(rootSelector))))) refresh()
  })
  watch.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-testid','aria-hidden','open']})
  win.addEventListener('resize',refresh,opt)
  doc.addEventListener('scroll',refresh,{...opt,capture:true,passive:true})
  doc.addEventListener('visibilitychange',()=>{
    if(doc.hidden){
      win.cancelAnimationFrame(frame);frame=0
      for(const p of pets.values())p.reset()
    }else refresh()
  },opt)
  function join(){
    owners++
    let done=false
    return ()=>{
      if(done)return
      done=true
      if(--owners)return
      closed=true;abort.abort();watch.disconnect();win.cancelAnimationFrame(frame)
      for(const p of pets.values())p.remove()
      pets.clear();delete shared[slot]
    }
  }
  shared[slot]={join}
  refresh()
  return join()
}