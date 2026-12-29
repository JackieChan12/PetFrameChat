import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const s = fs.readFileSync('engine/pokemon-overlay.js', 'utf8')

// 1. Test BOTH fallback WebP mode AND 96-frame articulated Atlas runtime mode!
function createHarness(withLoadedAtlas) {
  let time = 10000
  const draws = []
  const classes = new Set()
  const hooks = {}, listeners = {}, win = {}
  class MockImg {
    constructor() {
      if (withLoadedAtlas) this.naturalWidth = 1920
    }
  }
  const img = { src: '' }
  const buddy = {
    offsetWidth: 96,
    offsetHeight: 90,
    classList: {
      add: k => classes.add(k),
      remove: (...ks) => ks.forEach(k => classes.delete(k)),
      toggle() {}
    },
    style: {},
    querySelector: () => img,
    addEventListener: (k, f) => (hooks[k] = f)
  }
  const ctx = new Proxy(
    {
      drawImage(_im, ...args) {
        assert(args.every(Number.isFinite), 'drawImage finite args')
        draws.push(args)
      }
    },
    { get: (o, k) => o[k] || (() => {}) }
  )
  const canvas = { clientWidth: 640, clientHeight: 196, getContext: () => ctx }
  const styles = { setProperty() {} }
  let mounted = false
  const stage = {
    dataset: {},
    style: styles,
    querySelector: q => (q.endsWith('buddy') ? buddy : q.endsWith('canvas') ? canvas : null)
  }
  const host = {
    classList: { add() {}, remove() {} },
    isConnected: true,
    style: styles,
    querySelector: () => (mounted ? stage : null),
    appendChild() { mounted = true },
    contains: () => true
  }
  const doc = {
    querySelectorAll: () => [],
    querySelector: () => host,
    createElement: () => stage,
    addEventListener: (k, f) => (listeners[k] = f)
  }
  const code =
    s.slice(0, s.indexOf('  if (document.readyState')) +
    `
activeKey='ash_greninja';ensureMounted();bindTriggers()
window.test={
  tickFrame,onTypingPulse,castSignatureMove,drawPackMovie,
  pack:THEMES.ash_greninja,order:ORDER,
  get pose(){return currentPoseName},
  get actor(){return packActors.ash_greninja},
  get shot(){return !!customCast}
}
})();`
  new Function('window', 'document', 'Image', 'localStorage', 'Date', 'requestAnimationFrame', 'setTimeout', code)(
    win,
    doc,
    MockImg,
    { getItem: () => null },
    { now: () => time },
    () => 1,
    () => 1
  )
  img.src = win.test.pack.poses.idle.src
  return {
    api: win.test,
    img,
    draws,
    classes,
    listeners,
    hooks,
    ctx,
    advance(dt) {
      time += dt
      win.test.tickFrame()
    }
  }
}

// A. Verify pose state transitions (idle -> charge -> cast -> idle) on both beam & projectile
{
  const h = createHarness(false)
  assert.ok(h.api.order.includes('ash_greninja'))
  for (const effect of ['beam', 'projectile']) {
    h.api.pack.effect = effect
    for (const [state, dt] of [['idle', 1000], ['charge', 20], ['cast', 20], ['cast', 630], ['idle', 230]]) {
      if (state === 'charge') h.api.onTypingPulse()
      if (state === 'cast' && dt === 20) h.api.castSignatureMove()
      h.advance(dt)
      assert.equal(h.img.src === h.api.pack.poses[state].src, true, `fallback ${effect}:${state}`)
    }
  }
}

// B. Verify 96-frame Articulated Atlas State Machine (idle -> windup -> charge -> winddown -> coil -> strike -> follow -> recover) + 192-frame Cinema Player!
{
  const h = createHarness(true)
  h.api.pack.effect = 'projectile'
  const visitedPhases = new Set()
  const recordPhase = f => {
    if (f < 24) visitedPhases.add('idle')
    else if (f < 36) visitedPhases.add('windup')
    else if (f < 60) visitedPhases.add('charge')
    else if (f < 68) visitedPhases.add('coil')
    else if (f < 78) visitedPhases.add('strike')
    else if (f < 86) visitedPhases.add('follow')
    else visitedPhases.add('recover')
  }

  // 1. Idle frames advance smoothly
  for (let i = 0; i < 15; i++) {
    h.advance(33)
    recordPhase(h.api.actor.frame)
  }
  assert.ok(h.classes.has('pack-atlas'), 'pack-atlas active when atlas Image loaded')

  // 2. Typing enters windup (24..35) -> charge hold loop (36..59)
  for (let i = 0; i < 30; i++) {
    h.api.onTypingPulse()
    h.advance(33)
    recordPhase(h.api.actor.frame)
  }
  assert.equal(h.api.actor.mode, 'charge')

  // 3. Cast sweeps through coil (60..67) -> strike (68..77) -> follow (78..85) -> recover (86..95) -> idle
  h.api.castSignatureMove()
  for (let i = 0; i < 40; i++) {
    h.advance(25)
    recordPhase(h.api.actor.frame)
  }
  for (const req of ['idle', 'windup', 'charge', 'coil', 'strike', 'follow', 'recover']) {
    assert.ok(visitedPhases.has(req), `Missing articulated phase: ${req}`)
  }
  assert.ok(h.draws.length > 60, 'Atlas frames drawn on canvas')

  // 4. Test 192-frame Cinema Player scrubber across all 192 frames
  const prevDraws = h.draws.length
  for (let n = 0; n < 192; n++) {
    assert.equal(h.api.drawPackMovie(h.ctx, 'ash_greninja', n, 196, 374, 2.25, 774), true)
  }
  assert.ok(h.draws.length - prevDraws >= 300, 'Cinema player rendered 192 character frames + sculptural VFX atlas tiles')
}

// Check the actual canvas calls at millisecond precision, including the release boundary.
for(const charged of [false,true]){
  const h=createHarness(true)
  h.advance(20)
  if(charged) for(let i=0;i<30;i++){h.api.onTypingPulse();h.advance(32)}
  h.api.castSignatureMove()
  const meta=h.api.pack.atlasMeta, release=meta.handTrack[71]
  const list=[]
  for(let t=0;t<=(charged?850:1080);t++){
    h.draws.length=0
    h.advance(t===0?0:1)
    const tiles=h.draws.filter(d=>d[2]===220)
    assert(tiles.length<=1,'only one effect owner at '+t)
    const f=h.api.actor.frame
    if(f>=36&&f<78)assert.equal(tiles.length,1,'effect gap '+t)
    if(tiles.length){
      const d=tiles[0], idx=d[0]/220+8*d[1]/176
      assert((f<71)===(idx<18),'release mismatch '+t)
      const x=d[4]+d[6]*(idx<18?.5:565/880)
      const y=d[5]+d[7]/2
      if(f>=65&&f<=71)list.push([x,y])
      if(f===71){
        assert(Math.abs(x-82-release[0])<.01)
        assert(Math.abs(y-175-release[1])<.01)
      }
    }
  }
  assert(list.length>80)
  for(let i=1;i<list.length;i++)assert(Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1])<2.5,'grip teleport')
  assert.equal(h.api.actor.mode,'idle')
}
// C. Verify standalone WebP animations (24/24/36 multi-frame!, alpha, zero leftover green, non-empty motion deltas!) & 96-tile Atlas!
for (const [k, n] of Object.entries({ idle: 24, charge: 24, cast: 36 })) {
  const buf = Buffer.from(fs.readFileSync(`assets/ash_greninja/${k}.webp`))
  const m = await sharp(buf).metadata()
  assert.equal(m.pages || 1, n, `${k} pages should be ${n}`)
  if(k==='cast'){
    assert.equal(m.loop,1)
    assert.equal(m.delay.reduce((a,b)=>a+b,0),850)
  }
  assert.equal(m.width, 160)
  assert.equal(m.pageHeight || m.height, 128)
  assert(m.hasAlpha, `${k} alpha`)

  const all = await sharp(buf, { animated: true }).ensureAlpha().raw().toBuffer()
  const frameBytes = 160 * 128 * 4
  let distinctTransitions = 0
  for (let f = 0; f < n; f++) {
    const off = f * frameBytes
    const nextOff = ((f + 1) % n) * frameBytes
    let diff = 0, green = 0, botPixels = 0
    for (let i = 0; i < 160 * 128; i++) {
      const j = off + i * 4
      if (all[j + 3] > 128) {
        const y = Math.floor(i / 160)
        if (y >= 118 && y <= 123) botPixels++
        if (all[j + 1] > 1.18 * Math.max(all[j], all[j + 2]) + 14) green++
      }
      if (all[j] !== all[nextOff + i * 4] || all[j + 3] !== all[nextOff + i * 4 + 3]) diff++
    }
    assert(botPixels > 0, `${k} frame ${f} grounded`)
    assert.equal(green, 0, `${k} frame ${f} zero green fringe`)
    if (diff > 20) distinctTransitions++
  }
  assert(distinctTransitions >= 16, `${k} has genuine frame-to-frame motion (${distinctTransitions}/${n} active transitions)`)
}

const atlasMeta = await sharp('assets/ash_greninja/atlas.webp').metadata()
assert.equal(atlasMeta.width, 160 * 12)
assert.equal(atlasMeta.height, 128 * 8)
assert(atlasMeta.hasAlpha)

console.log('PASS ash_greninja: 96-frame 7-phase articulated rig + 192-step cinema player + 24/24/36 multi-frame WebPs!')
